const reviewForm = document.querySelector('#review-form');
const reviewPassword = reviewForm.querySelector('#review-password');
const reviewError = reviewForm.querySelector('#review-error');
const passwordText = document.querySelector('[data-review-password]');
const expectedPassword = passwordText.textContent;
const copyButton = document.querySelector('#review-copy');

if (copyButton) {
  const copyFeedback = document.querySelector('#review-copy-feedback');
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    copyFeedback.textContent = '';
    try {
      await navigator.clipboard.writeText(expectedPassword);
      copyFeedback.textContent = 'Password copied.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(passwordText);
      selection.removeAllRanges();
      selection.addRange(range);
      copyFeedback.textContent = 'Copy the highlighted password using your browser’s menu.';
    }
  });
}

reviewForm.querySelector('button').disabled = false;
reviewForm.addEventListener('submit', event => {
  event.preventDefault();
  if (reviewPassword.value !== expectedPassword) {
    reviewError.hidden = false;
    reviewPassword.setAttribute('aria-invalid', 'true');
    reviewPassword.setAttribute('aria-describedby', reviewError.id);
    reviewPassword.focus();
    return;
  }
  try {
    sessionStorage.setItem('olive-grove-review-open', 'yes');
    location.reload();
  } catch {
    document.documentElement.removeAttribute('data-review-locked');
    document.querySelector('#main')?.focus();
  }
});
