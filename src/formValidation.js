
export function showMongolianValidation(event) {
  const field = event.target;

  if (!field || typeof field.setCustomValidity !== 'function') {
    return;
  }

  let message = '';

  if (field.validity.valueMissing) {
    message = 'Энэ талбарыг заавал бөглөнө үү.';
  } else if (field.validity.typeMismatch) {
    message = field.type === 'email'
      ? 'Зөв имэйл хаяг оруулна уу.'
      : 'Оруулсан мэдээллийн формат буруу байна.';
  } else if (field.validity.tooShort) {
    message = `Хамгийн багадаа ${field.minLength} тэмдэгт оруулна уу.`;
  } else if (field.validity.tooLong) {
    message = `Хамгийн ихдээ ${field.maxLength} тэмдэгт оруулна уу.`;
  } else if (field.validity.patternMismatch) {
    message = 'Оруулсан мэдээллийн формат буруу байна.';
  } else if (field.validity.rangeUnderflow) {
    message = `Утга ${field.min}-ээс бага байж болохгүй.`;
  } else if (field.validity.rangeOverflow) {
    message = `Утга ${field.max}-аас их байж болохгүй.`;
  } else if (field.validity.badInput) {
    message = 'Зөв утга оруулна уу.';
  }

  field.setCustomValidity(message);
}

export function clearMongolianValidation(event) {
  const field = event.target;

  if (field && typeof field.setCustomValidity === 'function') {
    field.setCustomValidity('');
  }
}
