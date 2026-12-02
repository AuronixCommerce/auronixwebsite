export function fieldValidationMessage(label: string, value: string, options: {required?: boolean; type?: string; minLength?: number; maxLength?: number}) {
  const text=value.trim();
  if(options.required && !text) return `${label} is required.`;
  if(options.type==='email' && text && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'Please enter a valid email.';
  if(text && options.minLength && text.length<options.minLength) return `${label} needs at least ${options.minLength} characters.`;
  if(options.maxLength && text.length>options.maxLength) return `${label} must be ${options.maxLength} characters or fewer.`;
  return '';
}
