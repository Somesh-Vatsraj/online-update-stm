// Enhance mobile nav / minimal public behaviour
document.addEventListener('click', function (e) {
  const a = e.target.closest('a');
  if (a && a.getAttribute('href') === '#') e.preventDefault();
});
