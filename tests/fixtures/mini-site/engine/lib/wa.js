// Pure lib shared by Node (sections) and the client bundle: no imports.
export function waLink(number, text) {
  return `https://wa.me/${String(number).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}
