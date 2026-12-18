if (window.location.pathname.includes('citizen-dashboard.html')) {
    const user = JSON.parse(localStorage.getItem('citizenUser'));
    const token = localStorage.getItem('access_token');
    
    if (!user || !token) {
        window.location.href = 'citizen-login.html';
    }
    
    document.getElementById('userName').innerText = user.full_name || user.name;
    
    let userComplaints = [];
    let selectedImageFile = null;
    
    const imageUploadArea = document.getElementById('imageUploadArea');
    const imageInput = document.getElementById('issueImage');
    const imagePreview = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    const removeImageBtn = document.getElementById('removeImageBtn');
    
    if (imageUploadArea) {
        imageUploadArea.addEventListener('click', () => {
            imageInput.click();
        });
        
        imageUploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            imageUploadArea.style.borderColor = '#1a5f6b';
        });
        
        imageUploadArea.addEventListener('dragleave', () => {
            imageUploadArea.style.borderColor = '#cfdfe6';
        });
        
        imageUploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            imageUploadArea.style.borderColor = '#cfdfe6';
            const file = e.dataTransfer.files[0];
            if (file && file.type.startsWith('image/')) {
                handleImageFile(file);
            }
        });
    }
    
    if (imageInput) {
        imageInput.addEventListener('change', (e) => {
            if (e.target.files && e.target.files[0]) {
                handleImageFile(e.target.files[0]);
            }
        });
    }
    
    function handleImageFile(file) {
        if (file.size > 5 * 1024 * 1024) {
            Swal.fire('Error', 'Image size must be less than 5MB', 'error');
            return;
        }
        selectedImageFile = file;
        const reader = new FileReader();
        reader.onload = (e) => {
            previewImg.src = e.target.result;
            imagePreview.style.display = 'block';
            imageUploadArea.style.display = 'none';
        };
        reader.readAsDataURL(file);
    }
    
    if (removeImageBtn) {
        removeImageBtn.addEventListener('click', () => {
            selectedImageFile = null;
            imageInput.value = '';
            imagePreview.style.display = 'none';
            imageUploadArea.style.display = 'block';
        });
    }
    
    async function fetchUserComplaints() {
        try {
            const response = await authFetch('/complaints/');
            if (response && response.ok) {
                const data = await response.json();
                userComplaints = data.complaints || [];
                updateCitizenStats();
                loadUserHistory();
                return userComplaints;
            }
        } catch (error) {
            console.error('Error fetching complaints:', error);
        }
        return [];
    }
    
    async function fetchRecentReports() {
        try {
            const response = await fetch(`${API_BASE_URL}/dashboard/recent`);
            if (response.ok) {
                const data = await response.json();
                renderCommunityReports(data.recent_complaints || []);
            }
        } catch (error) {
            console.error('Error fetching recent reports:', error);
        }
    }
    
    function updateCitizenStats() {
        const total = userComplaints.length;
        const resolved = userComplaints.filter(c => c.status === 'Resolved').length;
        const pending = userComplaints.filter(c => c.status === 'Pending' || c.status === 'In-Progress').length;
        
        document.getElementById('citizenTotalReports').innerText = total;
        document.getElementById('citizenResolvedReports').innerText = resolved;
        document.getElementById('citizenPendingReports').innerText = pending;
    }
    
    function renderCommunityReports(reports) {
        const container = document.getElementById('recentCommunityList');
        if (!reports || reports.length === 0) {
            container.innerHTML = '<div class="complaint-item">No reports yet. Be the first to report an issue!</div>';
            return;
        }
        
        container.innerHTML = reports.map(c => {
            let badgeClass = getStatusBadgeClass(c.status);
            return `<div class="complaint-item">
                        <div>
                            <strong>${escapeHtml(c.title)}</strong><br>
                            <small>📍 ${escapeHtml(c.location)} | by ${escapeHtml(c.user_name || 'Anonymous')}</small>
                        </div>
                        <div>
                            <span class="status-badge ${badgeClass}">${c.status}</span>
                            <small style="display:block;">${formatDate(c.created_at)}</small>
                        </div>
                    </div>`;
        }).join('');
    }
    
    async function submitReportWithImage(title, description, location, category, imageFile) {
        try {
            const formData = new FormData();
            formData.append('title', title);
            formData.append('description', description);
            formData.append('location', location);
            formData.append('category', category);
            if (imageFile) {
                formData.append('image', imageFile);
            }
            
            const token = localStorage.getItem('access_token');
            const response = await fetch(`${API_BASE_URL}/complaints/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                body: formData
            });
            
            console.log('Response status:', response.status);
            const rawText = await response.text();
            console.log('Raw response text:', rawText);
            
            let data;
            try {
                data = JSON.parse(rawText);
            } catch (jsonErr) {
                console.error('Failed to parse JSON response:', jsonErr);
                return { success: false, error: `Server error (${response.status}): ${rawText.substring(0, 150)}` };
            }
            
            if (response.ok) {
                return { success: true, complaint: data.complaint };
            } else {
                const errorMessage = data.error || data.msg || data.message || `Request failed with status ${response.status}`;
                return { success: false, error: errorMessage };
            }
        } catch (error) {
            console.error('Submit error:', error);
            return { success: false, error: error.message || 'Connection error' };
        }
    }
    
    async function trackComplaint(complaintId) {
        if (!complaintId) {
            console.log('No complaint ID provided');
            return null;
        }
        
        try {
            const encodedId = encodeURIComponent(complaintId);
            const url = `${API_BASE_URL}/complaints/track/${encodedId}`;
            console.log('Tracking URL:', url);
            
            const response = await fetch(url);
            console.log('Response status:', response.status);
            
            if (response.ok) {
                const data = await response.json();
                console.log('Complaint found:', data);
                return data.complaint;
            } else {
                const error = await response.json();
                console.log('Error:', error);
                return null;
            }
        } catch (error) {
            console.error('Track error:', error);
            return null;
        }
    }
    
    function showCitizenSection(section) {
        document.getElementById('homeSection').style.display = section === 'home' ? 'block' : 'none';
        document.getElementById('reportSection').style.display = section === 'report' ? 'block' : 'none';
        document.getElementById('trackSection').style.display = section === 'track' ? 'block' : 'none';
        document.getElementById('historySection').style.display = section === 'history' ? 'block' : 'none';
        
        document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
        const activeLink = document.querySelector(`.nav-links a[data-nav="${section}"]`);
        if (activeLink) activeLink.classList.add('active');
        
        if (section === 'home') {
            fetchRecentReports();
        }
        if (section === 'history') {
            loadUserHistory();
        }
        if (section === 'track') {
            document.getElementById('trackResult').innerHTML = '<div class="complaint-item">Enter a Complaint ID above to track your issue.</div>';
            document.getElementById('trackId').value = '';
        }
    }
    
    function loadUserHistory() {
        const container = document.getElementById('userComplaintsList');
        if (userComplaints.length === 0) {
            container.innerHTML = '<div class="complaint-item">No complaints submitted yet.</div>';
        } else {
            container.innerHTML = userComplaints.map(c => {
                let badgeClass = getStatusBadgeClass(c.status);
                let imageHtml = '';
                if (c.image_path) {
                    imageHtml = `<div class="complaint-image-thumb"><img src="${API_BASE_URL}/uploads/${c.image_path}" alt="Evidence" style="width:50px;height:50px;object-fit:cover;border-radius:8px;cursor:pointer;" onclick="window.open('${API_BASE_URL}/uploads/${c.image_path}', '_blank')"></div>`;
                }
                return `<div class="complaint-item">
                            <div>
                                <strong>${c.id}</strong> - ${escapeHtml(c.title)}<br>
                                <small>📍 ${escapeHtml(c.location)} | Submitted: ${formatDate(c.created_at)}</small>
                                ${imageHtml}
                            </div>
                            <div>
                                <span class="status-badge ${badgeClass}">${c.status}</span>
                            </div>
                        </div>`;
            }).join('');
        }
    }
    
    function logout() {
        localStorage.removeItem('access_token');
        localStorage.removeItem('citizenUser');
        localStorage.removeItem('adminUser');
        window.location.href = 'citizen-login.html';
    }
    
    document.querySelectorAll('.nav-links a[data-nav]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            showCitizenSection(link.getAttribute('data-nav'));
        });
    });
    
    document.querySelectorAll('.feature-card .btn-small').forEach(btn => {
        btn.addEventListener('click', () => showCitizenSection(btn.getAttribute('data-nav')));
    });
    
    document.getElementById('reportForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const title = document.getElementById('issueTitle').value.trim();
        const desc = document.getElementById('issueDesc').value.trim();
        const location = document.getElementById('issueLocation').value.trim();
        const category = document.getElementById('issueCategory').value;
        const feedback = document.getElementById('reportFeedback');
        const submitBtn = document.querySelector('#reportForm button[type="submit"]');
        
        if (!title || !desc || !location) {
            feedback.innerHTML = '<span style="color:#c2410c;">❌ Please fill all required fields.</span>';
            return;
        }
        
        if (!selectedImageFile) {
            feedback.innerHTML = '<span style="color:#c2410c;">❌ Please upload an image as evidence.</span>';
            return;
        }
        
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
        
        const result = await submitReportWithImage(title, desc, location, category, selectedImageFile);
        
        if (result.success) {
            feedback.innerHTML = `<span style="color:#2b7a62;">✅ Report submitted! ID: ${result.complaint.id}</span>`;
            document.getElementById('reportForm').reset();
            selectedImageFile = null;
            imagePreview.style.display = 'none';
            imageUploadArea.style.display = 'block';
            imageInput.value = '';
            await fetchUserComplaints();
            updateCitizenStats();
            loadUserHistory();
            fetchRecentReports();
        } else {
            feedback.innerHTML = `<span style="color:#c2410c;">❌ ${result.error}</span>`;
        }
        
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Report';
        
        setTimeout(() => feedback.innerHTML = '', 3000);
    });
    
    document.getElementById('searchComplaintBtn').addEventListener('click', async () => {
        const searchInput = document.getElementById('trackId');
        const searchVal = searchInput ? searchInput.value.trim() : '';
        const container = document.getElementById('trackResult');
        
        console.log('Search button clicked');
        console.log('Search value:', searchVal);
        
        if (!searchVal) {
            container.innerHTML = '<div class="complaint-item">Please enter a Complaint ID</div>';
            return;
        }
        
        const complaint = await trackComplaint(searchVal);
        
        if (complaint) {
            let badgeClass = getStatusBadgeClass(complaint.status);
            let imageHtml = '';
            if (complaint.image_path) {
                imageHtml = `<div style="margin-top:10px;"><img src="${API_BASE_URL}/uploads/${complaint.image_path}" alt="Evidence" style="max-width:200px;max-height:150px;border-radius:8px;cursor:pointer;" onclick="window.open('${API_BASE_URL}/uploads/${complaint.image_path}', '_blank')"></div>`;
            }
            container.innerHTML = `<div class="complaint-item" style="flex-direction:column;">
                                        <h4>${escapeHtml(complaint.title)} (${complaint.id})</h4>
                                        <p>${escapeHtml(complaint.description)}</p>
                                        <small>📍 ${escapeHtml(complaint.location)} | 🏷️ ${complaint.category}</small>
                                        <div><span class="status-badge ${badgeClass}">${complaint.status}</span></div>
                                        ${imageHtml}
                                    </div>`;
        } else {
            container.innerHTML = '<div class="complaint-item">❌ No complaint found with ID: ' + searchVal + '</div>';
        }
    });
    
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
    
    (async function init() {
        await fetchUserComplaints();
        await fetchRecentReports();
        showCitizenSection('home');
    })();
}