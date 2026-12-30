//! The short activation code: 16 Crockford symbols (`XXXX-XXXX-XXXX-XXXX`), the same
//! alphabet and grouping as the device code, so the customer reads both the same way.
//!
//! 16 symbols × 5 bits = 80 bits, and all 80 carry the proof: the first 10 bytes of
//! HMAC-SHA256 over `"mizanpos-activation-v1" ‖ device_code ‖ "lifetime"`, keyed with a
//! secret derived from the owner's private seed. There is no check symbol — a mistyped
//! code simply fails the MAC (a guess succeeds with probability 2⁻⁸⁰), and the code is
//! bound to one PC: another PC's device code gives another MAC, so a shared code does
//! not activate a second till. Comparison is constant-time.
//!
//! Honest limit (docs/release/licensing.md § Limits): an 80-bit code cannot carry an
//! Ed25519 signature, so verification is symmetric — the app must hold the secret. It is
//! stored split into four fragments, each XOR-masked with a hash of the owner's public
//! key, and rebuilt only in memory; that stops a casual reader, not someone who reads
//! this open source or the binary and rebuilds it. The long `DZL1.` signed key stays
//! accepted for anyone who wants the stronger form. The private seed itself never
//! enters this repository: it lives only in the owner's generator app, which derives
//! the same secret and prints the code.

use crate::device::{ALPHABET, fold};
use crate::keys::PUBLIC_KEYS;
use sha2::{Digest, Sha256};

const MAC_CONTEXT: &[u8] = b"mizanpos-activation-v1\x00";
const FRAGMENT_CONTEXT: &[u8] = b"mizanpos-short-fragment\x00";

/// The verification secret, masked in four fragments (see the module note). Rotating it
/// means a new seed in the generator and new fragments here, in the same release.
const FRAGMENTS: [[u8; 8]; 4] = [
    [0xe4, 0xc7, 0xf4, 0x0f, 0xec, 0x05, 0xc4, 0xf7],
    [0xf6, 0xa4, 0xd3, 0x0d, 0x42, 0x6e, 0x86, 0x7b],
    [0xa7, 0xd4, 0xd3, 0x69, 0x7c, 0x7c, 0xa1, 0x89],
    [0xc5, 0x46, 0xda, 0x82, 0xca, 0xda, 0x0b, 0x6a],
];

fn sha256(parts: &[&[u8]]) -> [u8; 32] {
    let mut hasher = Sha256::new();
    for part in parts {
        hasher.update(part);
    }
    let mut out = [0_u8; 32];
    out.copy_from_slice(hasher.finalize().as_slice());
    out
}

/// The secret rebuilt from its fragments, masked by the owner's public key (`k2`, the
/// last key in the ring): changing the public key without the fragments breaks every
/// short code, the same tripwire `keys::keyring_intact` gives the signed keys.
fn secret() -> [u8; 32] {
    let public = PUBLIC_KEYS.last().map_or([0_u8; 32], |key| key.bytes);
    let mut out = [0_u8; 32];
    for (index, fragment) in FRAGMENTS.iter().enumerate() {
        let mask = sha256(&[FRAGMENT_CONTEXT, &[index as u8], &public]);
        for (slot, (byte, pad)) in out[index * 8..index * 8 + 8]
            .iter_mut()
            .zip(fragment.iter().zip(mask.iter()))
        {
            *slot = byte ^ pad;
        }
    }
    out
}

/// HMAC-SHA256 (RFC 2104) over `message`, keyed with `key`.
fn hmac_sha256(key: &[u8; 32], message: &[u8]) -> [u8; 32] {
    let mut inner_pad = [0x36_u8; 64];
    let mut outer_pad = [0x5c_u8; 64];
    for (index, byte) in key.iter().enumerate() {
        inner_pad[index] ^= byte;
        outer_pad[index] ^= byte;
    }
    let inner = sha256(&[&inner_pad, message]);
    sha256(&[&outer_pad, &inner])
}

/// The 10 MAC bytes a lifetime code for `device_code` must carry.
fn expected_mac(device_code: &str) -> [u8; 10] {
    let mut message = MAC_CONTEXT.to_vec();
    message.extend_from_slice(device_code.as_bytes());
    message.extend_from_slice(b"\x00lifetime");
    let mac = hmac_sha256(&secret(), &message);
    let mut out = [0_u8; 10];
    out.copy_from_slice(&mac[..10]);
    out
}

/// 10 bytes as 16 Crockford symbols in four groups of four.
fn encode(mac: &[u8; 10]) -> String {
    let mut symbols = String::with_capacity(16);
    let mut acc: u32 = 0;
    let mut bits: u32 = 0;
    for byte in mac {
        acc = (acc << 8) | u32::from(*byte);
        bits += 8;
        while bits >= 5 {
            bits -= 5;
            symbols.push(char::from(ALPHABET[((acc >> bits) & 0x1f) as usize]));
        }
        acc &= (1 << bits) - 1;
    }
    let groups: Vec<&str> = (0..4).map(|i| &symbols[i * 4..i * 4 + 4]).collect();
    groups.join("-")
}

/// The symbols of a code as typed: folded like a device code (invisible marks dropped,
/// Arabic-Indic digits read as ASCII), upper-cased, dashes and spaces skipped, `O` for
/// `0` and `I`/`L` for `1`; `None` unless exactly 16 alphabet symbols remain.
fn parse(text: &str) -> Option<[u8; 10]> {
    let mut values = [0_u8; 16];
    let mut count = 0;
    for c in text.chars().filter_map(fold) {
        if c.is_whitespace() || c == '-' {
            continue;
        }
        let c = match c.to_ascii_uppercase() {
            'O' => '0',
            'I' | 'L' => '1',
            other => other,
        };
        let value = ALPHABET.iter().position(|s| char::from(*s) == c)?;
        *values.get_mut(count)? = u8::try_from(value).ok()?;
        count += 1;
    }
    if count != 16 {
        return None;
    }
    let mut mac = [0_u8; 10];
    let mut acc: u32 = 0;
    let mut bits: u32 = 0;
    let mut at = 0;
    for value in values {
        acc = (acc << 5) | u32::from(value);
        bits += 5;
        if bits >= 8 {
            bits -= 8;
            mac[at] = ((acc >> bits) & 0xff) as u8;
            at += 1;
            acc &= (1 << bits) - 1;
        }
    }
    Some(mac)
}

/// Whether `text` has the shape of a short code (16 symbols), right or wrong: the
/// caller answers a wrong one `license_invalid`, never a shape error.
pub fn has_shape(text: &str) -> bool {
    parse(text).is_some()
}

/// The canonical `XXXX-XXXX-XXXX-XXXX` when `text` is this PC's lifetime code;
/// `None` for another PC's code, a mistyped symbol, or anything else.
pub fn verify_short(text: &str, device_code: &str) -> Option<String> {
    let given = parse(text)?;
    let expected = expected_mac(device_code);
    // Constant-time: every byte is compared, however early they differ.
    let mut difference = 0_u8;
    for (a, b) in given.iter().zip(expected.iter()) {
        difference |= a ^ b;
    }
    (difference == 0).then(|| encode(&expected))
}

/// A stable licence id for a short code (the payload the engine journals): the first
/// 16 bytes of a hash of the device code, shaped as a UUID. Deterministic, so
/// re-activating the same code is the same licence, and it names no customer.
pub fn licence_id(device_code: &str) -> String {
    let digest = sha256(&[b"mizanpos-short-id\x00", device_code.as_bytes()]);
    let mut bytes = [0_u8; 16];
    bytes.copy_from_slice(&digest[..16]);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    let hex = hex::encode(bytes);
    format!(
        "{}-{}-{}-{}-{}",
        &hex[0..8],
        &hex[8..12],
        &hex[12..16],
        &hex[16..20],
        &hex[20..32]
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The generator app's output for this device code, pinned: the two
    /// implementations (this crate and the owner's app) must agree forever.
    const DEVICE: &str = "DZPOS-43CC-M9MK-7YBP-BPZH";
    const CODE: &str = "X4CJ-BX55-KXAJ-HQPE";

    #[test]
    fn the_generator_code_verifies_for_its_device_only() {
        assert_eq!(verify_short(CODE, DEVICE).as_deref(), Some(CODE));
        // Typed the way a chat delivers it: lower case, spaces, O for 0, I/L for 1.
        assert_eq!(
            verify_short("x4cj bx55 kxaj hqpe", DEVICE).as_deref(),
            Some(CODE)
        );
        // Another PC: the same code is worthless there.
        assert_eq!(verify_short(CODE, "DZPOS-0000-0000-0000-0000"), None);
        // One symbol wrong, or two swapped: refused.
        assert_eq!(verify_short("X4CJ-BX55-KXAJ-HQPF", DEVICE), None);
        assert_eq!(verify_short("4XCJ-BX55-KXAJ-HQPE", DEVICE), None);
        // Not the shape at all.
        assert!(!has_shape("DZL1.abc.def"));
        assert!(!has_shape("X4CJ-BX55-KXAJ"));
        assert!(has_shape(CODE));
    }

    #[test]
    fn encode_and_parse_round_trip() {
        for mac in [[0_u8; 10], [0xff; 10], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]] {
            assert_eq!(parse(&encode(&mac)), Some(mac));
        }
        assert_eq!(encode(&[0; 10]), "0000-0000-0000-0000");
    }
}
