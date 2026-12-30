// Les positions physiques fonctionnent sans Maj sur le clavier AZERTY.
export function digitSkill(code: string, bindings: string[]) {
  return /^Digit[1-5]$/.test(code) && bindings.slice(4).join('') === '12345'
    ? code.slice(5)
    : undefined;
}
