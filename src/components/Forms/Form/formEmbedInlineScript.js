/**
 * Inline script template for form embed code.
 * This runs in the context of the embedded page when users paste the embed code.
 */
export function getEmbedInlineScript(formServiceURL, formUuid) {
  return `
const FormServiceURL = '${formServiceURL}';
const formUuid = '${formUuid}';
const formElement = document.forms[formUuid];
const formContainer = new XplFormContainer(FormServiceURL);
const loadRecaptcha = (formConfig) => {
  const { template } = formConfig;
  const key = template.use_recaptcha ? template.recaptcha_key : null;
  if (key) XplFormAPI.loadRecaptchaScript(key);
};
formContainer.load(formUuid).then(loadRecaptcha);

const initSignatureCanvas = () => {
  const canvas = document.getElementById('bb_signature_canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  let isDrawing = false;
  let lastX = 0;
  let lastY = 0;

  const getCoordinates = (e) => {
    const rect = canvas.getBoundingClientRect();
    const displayWidth = rect.width;
    const displayHeight = rect.height;
    const internalWidth = canvas.width;
    const internalHeight = canvas.height;
    const scaleX = internalWidth / displayWidth;
    const scaleY = internalHeight / displayHeight;

    let clientX, clientY;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    return {
      x: Math.max(0, Math.min(x, internalWidth)),
      y: Math.max(0, Math.min(y, internalHeight)),
    };
  };

  const startDrawing = (e) => {
    e.preventDefault();
    isDrawing = true;
    const coords = getCoordinates(e);
    lastX = coords.x;
    lastY = coords.y;
  };

  const draw = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    const coords = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
    lastX = coords.x;
    lastY = coords.y;
  };

  const stopDrawing = (e) => {
    e.preventDefault();
    isDrawing = false;
    const form =
      canvas.closest('form') || document.getElementById('bb_form');
    if (!form) return;

    let signatureInput = form.querySelector(
      'input[name="signature_data"]'
    );
    if (!signatureInput) {
      signatureInput = document.createElement('input');
      signatureInput.type = 'hidden';
      signatureInput.name = 'signature_data';
      form.appendChild(signatureInput);
    }
    signatureInput.value = canvas.toDataURL();
  };

  window.clearSignature = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const form =
      canvas.closest('form') || document.getElementById('bb_form');
    if (form) {
      const signatureInput = form.querySelector(
        'input[name="signature_data"]'
      );
      if (signatureInput) {
        signatureInput.value = '';
      }
    }
  };

  canvas.addEventListener('mousedown', startDrawing);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup', stopDrawing);
  canvas.addEventListener('mouseout', stopDrawing);
  canvas.addEventListener('touchstart', startDrawing);
  canvas.addEventListener('touchmove', draw);
  canvas.addEventListener('touchend', stopDrawing);
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSignatureCanvas);
} else {
  setTimeout(initSignatureCanvas, 100);
}

window.onXplFormLocationChange = (selectElement) =>
  formContainer.load(selectElement.value);
window.onXplFormSubmit = async (event) => {
  event.preventDefault();
  event.stopPropagation();
  const form = new XplFormAPI(
    FormServiceURL,
    event.target,
    formContainer
  );
  const recaptchaKey = form.getRecaptchaKey();
  if (recaptchaKey)
    window.grecaptcha.ready(() =>
      window.grecaptcha
        .execute(recaptchaKey, { action: 'submit' })
        .then((recaptchaResponse) => form.submit(recaptchaResponse))
    );
  else form.submit();
};
`;
}
