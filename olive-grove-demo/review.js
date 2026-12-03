const reviewForm = document.querySelector('#review-form');
const reviewPassword = reviewForm.querySelector('#review-password');
const reviewError = reviewForm.querySelector('#review-error');
const expectedPassword = document.querySelector('[data-review-password]').textContent;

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
