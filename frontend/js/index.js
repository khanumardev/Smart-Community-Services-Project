

function updateLandingStats() {
    const total = complaints.length;
    const resolved = complaints.filter(c => c.status === 'Resolved').length;
    const uniqueUsers = new Set(complaints.map(c => c.userEmail)).size;
    document.getElementById('statTotal') && (document.getElementById('statTotal').innerText = total);
    document.getElementById('statResolved') && (document.getElementById('statResolved').innerText = resolved);
    document.getElementById('statActive') && (document.getElementById('statActive').innerText = uniqueUsers + 5 || 18);
}

function renderRecentComplaints() {
    const container = document.getElementById('recentComplaintsList');
    if (!container) return;
    const recent = [...complaints].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 3);
    container.innerHTML = recent.map(c => {
        let badgeClass = c.status === 'Pending' ? 'status-pending' : (c.status === 'In-Progress' ? 'status-progress' : 'status-resolved');
        return `<div class="complaint-item"><div><strong>${c.title}</strong><br><small>📍 ${c.location} | by ${c.userName}</small></div><div><span class="status-badge ${badgeClass}">${c.status}</span></div></div>`;
    }).join('');
}

updateLandingStats();
renderRecentComplaints();