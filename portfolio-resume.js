const form = document.querySelector('#experience form');
const employer = form.querySelector('#employer');
const skill = form.querySelector('#skill');
const statusLine = document.querySelector('#experience [role="status"]');
const entries = document.querySelectorAll('#experience article');
const examples = document.querySelector('.examples');

function applyFilters() {
  const matchesSkill = item => !skill.value || item.dataset.skills.split(' ').includes(skill.value);
  let count = 0;
  for (const entry of entries) {
    entry.hidden = (employer.value && entry.id !== employer.value) || !matchesSkill(entry);
    if (!entry.hidden) count++;
  }
  statusLine.textContent = count
    ? `Showing ${count} of ${entries.length} experience entries.`
    : 'No matching experience. Clear filters or choose another skill.';
  for (const project of examples.children) project.hidden = !matchesSkill(project);
  examples.nextElementSibling.hidden = Boolean(examples.querySelector('li:not([hidden])'));
}

form.addEventListener('change', applyFilters);
form.addEventListener('reset', () => requestAnimationFrame(applyFilters));
window.addEventListener('pageshow', applyFilters);
form.hidden = false;
applyFilters();
