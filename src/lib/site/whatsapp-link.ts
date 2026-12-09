/** wa.me link with an optional pre-filled message. Pakistani 03xx numbers become 923xx. */
export function whatsappLink(number: string | null, message?: string) {
  if (!number) return null;
  let digits = number.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = `92${digits.slice(1)}`;
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
