export const meta = {
  title: 'Help Center',
  subtitle: 'Guides, troubleshooting, and support for your Smart Living System.'
};

export function render(container) {
  container.innerHTML = `
    <div class="scaffold-banner">
      <span class="badge badge-neutral" style="width:fit-content;">Queued</span>
      <h2 class="card-title">Help Center</h2>
      <p class="text-muted">FAQs, device pairing guides, and support links will go here.</p>
    </div>
  `;
}
