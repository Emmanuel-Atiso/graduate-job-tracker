'use strict';

/* This function runs on a job advert, not in the tracker.
   app.js turns it into a bookmark. When someone presses that bookmark, it
   reads the advert and opens the tracker with the form filled in. */

function readJobPage(trackerAddress) {
  const job = { link: location.href.split('#')[0] };

  // Many job sites describe the advert in a hidden block that search engines
  // use. It is called a "JobPosting", and it gives us tidy details.
  let posting = null;
  const search = item => {
    if (!item || typeof item !== 'object' || posting) return;
    if ([].concat(item['@type']).includes('JobPosting')) posting = item;
    else Object.values(item).forEach(search);
  };
  document.querySelectorAll('script[type="application/ld+json"]').forEach(block => {
    try { search(JSON.parse(block.textContent)); } catch (error) { /* skip a damaged block */ }
  });

  if (posting) {
    const company = posting.hiringOrganization;
    const place = [].concat(posting.jobLocation)[0];
    const address = place && place.address;
    job.role = posting.title;
    job.company = company && (company.name || company);
    job.place = address && (address.addressLocality || address.addressRegion || address);
    job.due = String(posting.validThrough || '').slice(0, 10);
  }

  // If there is no hidden block, use the main heading as the role.
  if (typeof job.role !== 'string' || !job.role) {
    const heading = document.querySelector('h1');
    job.role = (heading && heading.textContent.trim()) || document.title;
  }

  // Only plain text goes to the tracker. Text after # in an address stays in
  // the browser and is not sent to the website's server.
  for (const key in job) job[key] = typeof job[key] === 'string' ? job[key].slice(0, 600) : '';
  const address = trackerAddress + '#add=' + encodeURIComponent(JSON.stringify(job));
  if (!window.open(address)) location.href = address;
}
