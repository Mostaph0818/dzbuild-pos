export const PIN_PATTERN = /^\d{4,8}$/;

/** Validation keys for a new PIN and its confirmation; the only copy of these form rules.
 * Any 4-8 digits go, simple runs included: the user chooses their code. */
export function pinErrors(pin: string, confirm: string): Partial<Record<"pin" | "pinConfirm", string>> {
  const errors: Partial<Record<"pin" | "pinConfirm", string>> = {};
  if (!PIN_PATTERN.test(pin)) errors.pin = "validation:pinFormat";
  if (pin !== confirm) errors.pinConfirm = "validation:pinMismatch";
  return errors;
}
