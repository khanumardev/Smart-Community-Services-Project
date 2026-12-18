let allComplaints = [];
let currentComplaintForAssignment = null;

if (window.location.pathname.includes('admin-dashboard.html')) {
    const admin = JSON.parse(localStorage.getItem('adminUser'));
    const token = localStorage.getItem('access_token');
    
    if (!admin || !token) {
        window.location.href = 'admin-login.html';
    }
    
    document.getElementById('adminName').innerText = admin.full_name || admin.name;
    
    async function fetchAllComplaints() {
        try {
            const response = await authFetch('/admin/complaints');
            if (response && response.ok) {
                const data = await response.json();
                allComplaints = data.complaints || [];
                renderAdminComplaints();
                updateAdminStats();
                return allComplaints;
            }
        } catch (error) {
            console.error('Error fetching complaints:', error);
        }
        return [];
    }
    
    async function updateComplaintStatus(complaintId, newStatus) {
        try {
            const encodedId = encodeURIComponent(complaintId);
            const response = await authFetch(`/admin/complaints/${encodedId}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status: newStatus })
            });
            
            if (response && response.ok) {
                const data = await response.json();
                return { success: true, complaint: data.complaint };
            } else if (response) {
                const error = await response.json();
                return { success: false, error: error.error };
            }
        } catch (error) {
            console.error('Status update error:', error);
        }
        return { success: false };
    }
    
    async function assignStaffToComplaint(complaintId, assignmentData) {
        try {
            const encodedId = encodeURIComponent(complaintId);
            const response = await authFetch(`/admin/complaints/${encodedId}/assign`, {
                method: 'POST',
                body: JSON.stringify(assignmentData)
            });
            
            if (response && response.ok) {
                const data = await response.json();
                return { success: true, complaint: data.complaint };
            } else if (response) {
                const error = await response.json();
                return { success: false, error: error.error || 'Assignment failed' };
            }
        } catch (error) {
            console.error('Staff assignment error:', error);
            return { success: false, error: error.message };
        }
        return { success: false, error: 'Unknown error' };
    }
    
    async function fetchDashboardStats() {
        try {
            const response = await authFetch('/admin/stats');
            if (response && response.ok) {
                const data = await response.json();
                updateStatsUI(data);
            }
        } catch (error) {
            console.error('Stats fetch error:', error);
        }
    }
    
    function updateStatsUI(stats) {
        document.getElementById('totalReports').innerText = stats.total || 0;
        document.getElementById('pendingReports').innerText = stats.pending || 0;
        document.getElementById('progressReports').innerText = stats.in_progress || 0;
        document.getElementById('resolvedReports').innerText = stats.resolved || 0;
        
        const badge = document.getElementById('pendingBadge');
        if (badge) {
            badge.innerText = stats.pending || 0;
            badge.style.display = stats.pending > 0 ? 'inline-block' : 'none';
        }
        
        if (stats.category_distribution) {
            updateAnalytics(stats);
        }
    }
    
    function updateAdminStats() {
        fetchDashboardStats();
    }
    
    function updatePendingBadge() {
        fetchDashboardStats();
    }
    
    function updateAnalytics(stats) {
        const total = stats.total || 0;
        const resolved = stats.resolved || 0;
        document.getElementById('analyticsText').innerHTML = `📊 Resolution Rate: ${total ? Math.round((resolved / total) * 100) : 0}% | Total Reports: ${total} | Active Citizens: ${stats.active_citizens || 0}`;
        
        const categoryCount = stats.category_distribution || {};
        const categories = ['Garbage', 'Streetlight', 'Water Leakage', 'Road Damage', 'Other'];
        const barsContainer = document.getElementById('categoryBars');
        
        barsContainer.innerHTML = categories.map(cat => {
            const count = categoryCount[cat] || 0;
            const width = total ? (count / total) * 100 : 0;
            return `
                <div class="category-bar">
                    <span class="bar-label">${cat}:</span>
                    <div class="bar-fill-container">
                        <div class="bar-fill" style="width: ${width}%;">${count > 0 ? count : ''}</div>
                    </div>
                    <span class="bar-count">${count}</span>
                </div>
            `;
        }).join('');
    }
    
    function showNotificationModal() {
        const pendingComplaints = allComplaints.filter(c => c.status === 'Pending');
        if (pendingComplaints.length === 0) {
            Swal.fire('No Pending Reports', 'All complaints have been resolved!', 'success');
            return;
        }
        
        let html = '<div style="max-height:400px;overflow-y:auto;">';
        pendingComplaints.forEach(c => {
            html += `<div style="border-bottom:1px solid #e2edf2;padding:12px;"><strong>${c.id}</strong><br>${c.title}<br><small>${c.location}</small></div>`;
        });
        html += '</div>';
        
        Swal.fire({ title: `Pending Reports (${pendingComplaints.length})`, html: html, confirmButtonColor: '#1a5f6b' });
    }
    
    function viewComplaintImage(imagePath) {
        const modal = document.getElementById('viewImageModal');
        const img = document.getElementById('viewImageModalImg');
        if (imagePath) {
            img.src = `${API_BASE_URL}/uploads/${imagePath}`;
            modal.style.display = 'flex';
        } else {
            Swal.fire('No Image', 'No image available for this complaint', 'info');
        }
    }
    
    function closeImageViewModal() {
        document.getElementById('viewImageModal').style.display = 'none';
    }
    
    window.closeImageViewModal = closeImageViewModal;
    
    function renderAdminComplaints() {
        const category = document.getElementById('filterCategory').value;
        const status = document.getElementById('filterStatus').value;
        const searchLoc = document.getElementById('searchLocation').value.toLowerCase();
        const fromDate = document.getElementById('filterDateFrom').value;
        const toDate = document.getElementById('filterDateTo').value;
        
        let filtered = [...allComplaints];
        
        if (category !== 'all') {
            filtered = filtered.filter(c => c.category === category);
        }
        if (status !== 'all') {
            filtered = filtered.filter(c => c.status === status);
        }
        if (searchLoc) {
            filtered = filtered.filter(c => c.location.toLowerCase().includes(searchLoc));
        }
        if (fromDate) {
            filtered = filtered.filter(c => c.created_at && c.created_at.split('T')[0] >= fromDate);
        }
        if (toDate) {
            filtered = filtered.filter(c => c.created_at && c.created_at.split('T')[0] <= toDate);
        }
        
        const container = document.getElementById('adminComplaintsList');
        if (filtered.length === 0) {
            container.innerHTML = '<div class="complaint-item">No complaints match the filters.</div>';
        } else {
            container.innerHTML = filtered.map(c => {
                const assignedStaffHtml = c.assigned_staff_name ? 
                    `<div class="assigned-staff"><i class="fas fa-user-check"></i> Assigned to: ${c.assigned_staff_name} (${c.assigned_department})</div>` : 
                    `<div class="assigned-staff" style="background:#fed7aa;"><i class="fas fa-user-clock"></i> Not assigned yet</div>`;
                
                return `
                    <div class="complaint-item">
                        <div style="flex:2">
                            <h4>${escapeHtml(c.title)} <span style="font-weight:normal; font-size:0.85rem;">(${c.id})</span></h4>
                            <small>📍 ${escapeHtml(c.location)} | 🏷️ ${c.category} | 👤 ${escapeHtml(c.user_name)}</small>
                            <p style="margin-top:5px;">${escapeHtml(c.description.substring(0, 100))}${c.description.length > 100 ? '...' : ''}</p>
                            ${assignedStaffHtml}
                            ${c.image_path ? `<div class="assigned-staff" style="background:#e8f4f8; margin-top:5px;"><i class="fas fa-image"></i> <button class="view-image-btn" data-image="${c.image_path}" style="background:none; border:none; color:#1a5f6b; cursor:pointer; text-decoration:underline;">View Evidence Image</button></div>` : '<div class="assigned-staff" style="background:#fed7aa; margin-top:5px;"><i class="fas fa-image"></i> No image uploaded</div>'}
                        </div>
                        <div style="display:flex; flex-direction:column; gap:8px;">
                            <select class="status-update" data-id="${c.id}" style="padding:0.4rem;border-radius:30px;">
                                <option value="Pending" ${c.status === 'Pending' ? 'selected' : ''}>⏳ Pending</option>
                                <option value="In-Progress" ${c.status === 'In-Progress' ? 'selected' : ''}>🔄 In-Progress</option>
                                <option value="Resolved" ${c.status === 'Resolved' ? 'selected' : ''}>✅ Resolved</option>
                            </select>
                            <button class="print-btn" 
                                data-id="${c.id}" 
                                data-title="${c.title.replace(/"/g, '&quot;')}" 
                                data-desc="${c.description.replace(/"/g, '&quot;')}" 
                                data-location="${c.location.replace(/"/g, '&quot;')}" 
                                data-category="${c.category}" 
                                data-status="${c.status}" 
                                data-user="${c.user_name.replace(/"/g, '&quot;')}" 
                                data-email="${c.user_email}" 
                                data-timestamp="${c.created_at}" 
                                style="background:#e2e8f0; border:none; border-radius:30px; padding:0.3rem 1rem; cursor:pointer;">
                                <i class="fas fa-print"></i> Print
                            </button>
                            <button class="assign-staff-btn" data-id="${c.id}" data-title="${c.title}" data-category="${c.category}" style="background:#1a5f6b; color:white; border:none; border-radius:30px; padding:0.3rem 1rem; cursor:pointer;">
                                <i class="fas fa-user-plus"></i> ${c.assigned_staff_name ? 'Re-assign' : 'Assign Staff'}
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        }
        
        document.querySelectorAll('.status-update').forEach(select => {
            select.addEventListener('change', async (e) => {
                const complaintId = e.target.dataset.id;
                const newStatus = e.target.value;
                const complaint = allComplaints.find(c => c.id === complaintId);
                
                if (complaint) {
                    const confirmed = await Swal.fire({
                        title: 'Confirm Status Change',
                        text: `Change complaint ${complaintId} status to ${newStatus}?`,
                        icon: 'warning',
                        showCancelButton: true,
                        confirmButtonColor: '#1a5f6b'
                    });
                    
                    if (confirmed.isConfirmed) {
                        const result = await updateComplaintStatus(complaintId, newStatus);
                        if (result.success) {
                            await fetchAllComplaints();
                            await fetchDashboardStats();
                            Swal.fire('Updated!', `Complaint status changed to ${newStatus}`, 'success');
                        } else {
                            e.target.value = complaint.status;
                            Swal.fire('Error', 'Failed to update status', 'error');
                        }
                    } else {
                        e.target.value = complaint.status;
                    }
                }
            });
        });
        
        document.querySelectorAll('.print-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const complaint = {
                    id: btn.dataset.id,
                    title: btn.dataset.title,
                    description: btn.dataset.desc,
                    location: btn.dataset.location,
                    category: btn.dataset.category,
                    status: btn.dataset.status,
                    userName: btn.dataset.user,
                    userEmail: btn.dataset.email,
                    timestamp: btn.dataset.timestamp
                };
                printComplaintDetails(complaint);
            });
        });
        
        document.querySelectorAll('.assign-staff-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                currentComplaintForAssignment = btn.dataset.id;
                const complaintTitle = btn.dataset.title;
                const complaintCategory = btn.dataset.category;
                showAssignStaffModal(currentComplaintForAssignment, complaintTitle, complaintCategory);
            });
        });
        
        document.querySelectorAll('.view-image-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                viewComplaintImage(btn.dataset.image);
            });
        });
    }
    
    function showAssignStaffModal(complaintId, complaintTitle, complaintCategory) {
        const modal = document.getElementById('assignStaffModal');
        const modalInfo = document.getElementById('modalComplaintInfo');
        modalInfo.innerHTML = `<strong>${complaintTitle}</strong><br>Category: ${complaintCategory}`;
        
        document.getElementById('departmentSelect').value = '';
        document.getElementById('staffSelect').innerHTML = '<option value="">Select department first</option>';
        document.getElementById('completionDate').value = '';
        document.getElementById('assignmentNotes').value = '';
        
        const suggestedDept = getSuggestedDepartment(complaintCategory);
        if (suggestedDept) {
            document.getElementById('departmentSelect').value = suggestedDept;
            updateStaffDropdown(suggestedDept);
        }
        
        modal.style.display = 'flex';
    }
    
    function closeAssignStaffModal() {
        document.getElementById('assignStaffModal').style.display = 'none';
        currentComplaintForAssignment = null;
    }
    
    window.closeAssignStaffModal = closeAssignStaffModal;
    
    async function confirmAssignment() {
        const department = document.getElementById('departmentSelect').value;
        const staffSelect = document.getElementById('staffSelect');
        const selectedStaffId = staffSelect.value;
        const completionDate = document.getElementById('completionDate').value;
        const notes = document.getElementById('assignmentNotes').value;
        
        if (!department) {
            Swal.fire('Error', 'Please select a department', 'warning');
            return;
        }
        
        if (!selectedStaffId) {
            Swal.fire('Error', 'Please select a staff member', 'warning');
            return;
        }
        
        const staffList = await fetchStaffMembers(department);
        const selectedStaff = staffList.find(s => s.id == selectedStaffId);
        
        if (!selectedStaff) {
            Swal.fire('Error', 'Staff member not found', 'error');
            return;
        }
        
        const assignmentData = {
            department: department,
            staff_name: selectedStaff.name,
            staff_position: selectedStaff.position,
            staff_phone: selectedStaff.phone,
            completion_date: completionDate || null,
            notes: notes || ''
        };
        
        try {
            const result = await assignStaffToComplaint(currentComplaintForAssignment, assignmentData);
            
            if (result.success) {
                closeAssignStaffModal();
                await fetchAllComplaints();
                await fetchDashboardStats();
                alert(`✓ Staff Assigned!\n\n${selectedStaff.name} from ${department} has been assigned.`);
            } else {
                alert('✗ Error: ' + (result.error || 'Failed to assign staff'));
            }
        } catch (error) {
            console.error('Assignment error:', error);
            Swal.fire('Error', 'Failed to assign staff. Check console for details.', 'error');
        }
    }
    
    function printComplaintDetails(complaint) {
        const printWindow = window.open('', '_blank', 'width=800,height=600');
        const printDate = new Date().toLocaleString();
        
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Complaint Report - ${complaint.id}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body { font-family: 'Inter', Arial, sans-serif; background: white; padding: 40px 20px; color: #1e2a3e; }
                    .print-container { max-width: 800px; margin: 0 auto; }
                    .print-header { text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #1a5f6b; }
                    .print-header h1 { color: #0b3b3f; font-size: 28px; }
                    .print-header .subtitle { color: #1a5f6b; font-size: 14px; margin-top: 5px; }
                    .complaint-card { border: 1px solid #e2edf2; border-radius: 24px; overflow: hidden; }
                    .card-header { background: linear-gradient(135deg, #0b3b3f 0%, #1a5f6b 100%); color: white; padding: 20px 25px; }
                    .card-header h2 { font-size: 22px; margin-bottom: 8px; }
                    .card-header .complaint-id { background: rgba(255,255,255,0.2); padding: 4px 12px; border-radius: 20px; font-size: 12px; display: inline-block; }
                    .card-body { padding: 25px; }
                    .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 20px; }
                    .info-item { border-bottom: 1px solid #eef2f5; padding-bottom: 12px; }
                    .info-label { font-size: 12px; text-transform: uppercase; color: #6b8a96; display: block; margin-bottom: 5px; }
                    .info-value { font-size: 16px; font-weight: 600; }
                    .description-section { margin-top: 20px; padding-top: 20px; border-top: 2px solid #eef2f5; }
                    .description-text { background: #f8fafc; padding: 15px; border-radius: 16px; line-height: 1.6; }
                    .status-badge { display: inline-block; padding: 6px 16px; border-radius: 50px; font-size: 13px; font-weight: 700; }
                    .status-Pending { background: #fed7aa; color: #9b4a00; }
                    .status-In-Progress { background: #bfdbfe; color: #1e3a8a; }
                    .status-Resolved { background: #c8e6df; color: #1f5f4c; }
                    .print-footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2edf2; color: #8aa9b3; font-size: 11px; }
                    .print-button { text-align: center; margin-bottom: 20px; }
                    .print-btn { background: #1a5f6b; color: white; border: none; padding: 12px 30px; border-radius: 40px; font-size: 16px; cursor: pointer; }
                    @media print { .print-button { display: none; } }
                </style>
            </head>
            <body>
                <div class="print-container">
                    <div class="print-button"><button class="print-btn" onclick="window.print()">🖨️ Print / Save as PDF</button></div>
                    <div class="print-header">
                        <h1>🏙️ Smart Community Service</h1>
                        <div class="subtitle">GCMS Sangota, Swat</div>
                        <div class="print-date">Report Generated: ${printDate}</div>
                    </div>
                    <div class="complaint-card">
                        <div class="card-header">
                            <h2>${escapeHtml(complaint.title)}</h2>
                            <span class="complaint-id">Complaint ID: ${complaint.id}</span>
                        </div>
                        <div class="card-body">
                            <div class="info-grid">
                                <div class="info-item"><span class="info-label">📍 Location</span><span class="info-value">${escapeHtml(complaint.location)}</span></div>
                                <div class="info-item"><span class="info-label">🏷️ Category</span><span class="info-value">${escapeHtml(complaint.category)}</span></div>
                                <div class="info-item"><span class="info-label">📊 Status</span><span class="info-value"><span class="status-badge status-${complaint.status.replace('-', '')}">${complaint.status}</span></span></div>
                                <div class="info-item"><span class="info-label">👤 Reported By</span><span class="info-value">${escapeHtml(complaint.userName)}</span></div>
                                <div class="info-item"><span class="info-label">📅 Date Reported</span><span class="info-value">${new Date(complaint.timestamp).toLocaleString()}</span></div>
                            </div>
                            <div class="description-section">
                                <span class="description-label">📝 Description</span>
                                <div class="description-text">${escapeHtml(complaint.description)}</div>
                            </div>
                        </div>
                    </div>
                    <div class="print-footer">
                        <p>Official complaint report from Smart Community Service Platform</p>
                        <p>© 2026 Smart Community Service — Transparency • Accountability • Smart Solutions</p>
                    </div>
                </div>
            </body>
            </html>
        `);
        
        printWindow.document.close();
    }
    
    function adminLogout() {
        localStorage.removeItem('access_token');
        localStorage.removeItem('adminUser');
        localStorage.removeItem('citizenUser');
        window.location.href = 'admin-login.html';
    }
    
    let currentEditStaffId = null;
    
    async function loadStaffList() {
        const department = document.getElementById('staffDepartmentFilter').value;
        const searchTerm = document.getElementById('staffSearch').value.toLowerCase();
        
        let staffList = await fetchStaffMembers(department === 'all' ? null : department);
        
        if (searchTerm) {
            staffList = staffList.filter(s => s.name.toLowerCase().includes(searchTerm));
        }
        
        const container = document.getElementById('staffList');
        if (staffList.length === 0) {
            container.innerHTML = '<div class="no-staff">No staff members found. Click "Add Staff Member" to create one.</div>';
            return;
        }
        
        container.innerHTML = staffList.map(staff => `
            <div class="staff-card">
                <div class="staff-card-header">
                    <h3>${escapeHtml(staff.name)}</h3>
                    <span class="staff-department-badge">${staff.department}</span>
                </div>
                <div class="staff-card-body">
                    <p><i class="fas fa-briefcase"></i> ${escapeHtml(staff.position)}</p>
                    <p><i class="fas fa-phone"></i> ${staff.phone || 'Not provided'}</p>
                    ${staff.email ? `<p><i class="fas fa-envelope"></i> ${escapeHtml(staff.email)}</p>` : ''}
                </div>
                <div class="staff-card-actions">
                    <button class="edit-staff-btn" data-id="${staff.id}" data-name="${escapeHtml(staff.name)}" data-department="${staff.department}" data-position="${escapeHtml(staff.position)}" data-phone="${staff.phone || ''}" data-email="${staff.email || ''}"><i class="fas fa-edit"></i> Edit</button>
                    <button class="delete-staff-btn" data-id="${staff.id}" data-name="${escapeHtml(staff.name)}"><i class="fas fa-trash"></i> Delete</button>
                </div>
            </div>
        `).join('');
        
        document.querySelectorAll('.edit-staff-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                currentEditStaffId = btn.dataset.id;
                document.getElementById('staffModalTitle').innerText = 'Edit Staff Member';
                document.getElementById('editStaffId').value = btn.dataset.id;
                document.getElementById('staffName').value = btn.dataset.name;
                document.getElementById('staffDepartment').value = btn.dataset.department;
                document.getElementById('staffPosition').value = btn.dataset.position;
                document.getElementById('staffPhone').value = btn.dataset.phone;
                document.getElementById('staffEmail').value = btn.dataset.email;
                document.getElementById('staffModal').style.display = 'flex';
            });
        });
        
        document.querySelectorAll('.delete-staff-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                const confirmed = await Swal.fire({
                    title: 'Delete Staff Member',
                    text: `Are you sure you want to delete ${btn.dataset.name}?`,
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonColor: '#d33',
                    confirmButtonText: 'Yes, delete'
                });

                if (confirmed.isConfirmed) {
                    const result = await deleteStaffMember(btn.dataset.id);
                    if (result.success) {
                        await loadStaffList();
                        alert('✓ Success!\n\nStaff member has been removed.');
                    } else {
                        alert('✗ Error: ' + (result.error || 'Failed to delete staff'));
                    }
                }
            });
        });
    }
    
    function openAddStaffModal() {
        currentEditStaffId = null;
        document.getElementById('staffModalTitle').innerText = 'Add Staff Member';
        document.getElementById('editStaffId').value = '';
        document.getElementById('staffName').value = '';
        document.getElementById('staffDepartment').value = '';
        document.getElementById('staffPosition').value = '';
        document.getElementById('staffPhone').value = '';
        document.getElementById('staffEmail').value = '';
        document.getElementById('staffModal').style.display = 'flex';
    }
    
    function closeStaffManagementModal() {
        document.getElementById('staffModal').style.display = 'none';
        currentEditStaffId = null;
    }
    
    window.closeStaffManagementModal = closeStaffManagementModal;
    
    const staffForm = document.getElementById('staffForm');
    if (staffForm) {
        staffForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            e.stopPropagation();

            const staffData = {
                name: document.getElementById('staffName').value.trim(),
                department: document.getElementById('staffDepartment').value,
                position: document.getElementById('staffPosition').value.trim(),
                phone: document.getElementById('staffPhone').value.trim(),
                email: document.getElementById('staffEmail').value.trim()
            };

            if (!staffData.name || !staffData.department || !staffData.position) {
                Swal.fire('Error', 'Please fill all required fields', 'warning');
                return;
            }

            let result;
            const isEditing = !!currentEditStaffId;
            if (isEditing) {
                result = await updateStaffMember(currentEditStaffId, staffData);
            } else {
                result = await addStaffMember(staffData);
            }

            if (result.success) {
                closeStaffManagementModal();
                await loadStaffList();
                const message = isEditing ? 'Staff member updated successfully!' : 'Staff member added successfully!';
                alert('✓ Success!\n\n' + message);
            } else {
                alert('✗ Error: ' + (result.error || 'Operation failed'));
            }
        });
    }
    
    const addStaffBtn = document.getElementById('addStaffBtn');
    if (addStaffBtn) {
        addStaffBtn.addEventListener('click', openAddStaffModal);
    }
    
    const refreshStaffBtn = document.getElementById('refreshStaffBtn');
    if (refreshStaffBtn) {
        refreshStaffBtn.addEventListener('click', loadStaffList);
    }
    
    const staffDepartmentFilter = document.getElementById('staffDepartmentFilter');
    if (staffDepartmentFilter) {
        staffDepartmentFilter.addEventListener('change', loadStaffList);
    }
    
    const staffSearch = document.getElementById('staffSearch');
    if (staffSearch) {
        staffSearch.addEventListener('input', loadStaffList);
    }
    
    const tabBtns = document.querySelectorAll('.tab-btn');
    const complaintsSection = document.querySelector('.admin-dashboard');
    const staffSection = document.getElementById('staffSection');

    function setActiveTab(tabName) {
        tabBtns.forEach(b => b.classList.remove('active'));
        const targetBtn = document.querySelector(`.tab-btn[data-tab="${tabName}"]`);
        if (targetBtn) targetBtn.classList.add('active');
        if (tabName === 'complaints') {
            complaintsSection.style.display = 'block';
            staffSection.style.display = 'none';
        } else {
            complaintsSection.style.display = 'none';
            staffSection.style.display = 'block';
        }
    }

    function getActiveTab() {
        const activeBtn = document.querySelector('.tab-btn.active');
        return activeBtn ? activeBtn.dataset.tab : 'complaints';
    }

    tabBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            if (btn.dataset.tab === 'complaints') {
                complaintsSection.style.display = 'block';
                staffSection.style.display = 'none';
            } else {
                complaintsSection.style.display = 'none';
                staffSection.style.display = 'block';
                loadStaffList();
            }
        });
    });
    
    const notificationContainer = document.querySelector('.notification-badge-container');
    if (notificationContainer) {
        notificationContainer.addEventListener('click', showNotificationModal);
    }
    
    const refreshAdminBtn = document.getElementById('refreshAdminBtn');
    if (refreshAdminBtn) {
        refreshAdminBtn.addEventListener('click', () => { fetchAllComplaints(); fetchDashboardStats(); });
    }
    
    const filterCategory = document.getElementById('filterCategory');
    if (filterCategory) {
        filterCategory.addEventListener('change', renderAdminComplaints);
    }
    
    const filterStatus = document.getElementById('filterStatus');
    if (filterStatus) {
        filterStatus.addEventListener('change', renderAdminComplaints);
    }
    
    const searchLocation = document.getElementById('searchLocation');
    if (searchLocation) {
        searchLocation.addEventListener('input', renderAdminComplaints);
    }
    
    const filterDateFrom = document.getElementById('filterDateFrom');
    if (filterDateFrom) {
        filterDateFrom.addEventListener('change', renderAdminComplaints);
    }
    
    const filterDateTo = document.getElementById('filterDateTo');
    if (filterDateTo) {
        filterDateTo.addEventListener('change', renderAdminComplaints);
    }
    
    const exportCSVBtn = document.getElementById('exportCSVBtn');
    if (exportCSVBtn) {
        exportCSVBtn.addEventListener('click', () => {
            const headers = ['ID', 'Title', 'Location', 'Category', 'Status', 'User', 'Date'];
            const rows = allComplaints.map(c => [c.id, c.title, c.location, c.category, c.status, c.user_name, formatDate(c.created_at)]);
            const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
            const blob = new Blob([csv], { type: 'text/csv' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `complaints_${new Date().toISOString().split('T')[0]}.csv`;
            link.click();
            URL.revokeObjectURL(link.href);
            Swal.fire('Exported!', 'CSV file downloaded', 'success');
        });
    }
    
    const adminLogoutBtn = document.getElementById('adminLogoutBtn');
    if (adminLogoutBtn) {
        adminLogoutBtn.addEventListener('click', adminLogout);
    }
    
    const departmentSelect = document.getElementById('departmentSelect');
    if (departmentSelect) {
        departmentSelect.addEventListener('change', (e) => updateStaffDropdown(e.target.value));
    }
    
    const confirmAssignBtn = document.getElementById('confirmAssignBtn');
    if (confirmAssignBtn) {
        confirmAssignBtn.addEventListener('click', confirmAssignment);
    }
    
    window.addEventListener('click', function(event) {
        const staffModal = document.getElementById('staffModal');
        const assignModal = document.getElementById('assignStaffModal');
        const viewImageModal = document.getElementById('viewImageModal');
        if (staffModal && event.target === staffModal) {
            event.stopPropagation();
            closeStaffManagementModal();
        }
        if (assignModal && event.target === assignModal) {
            event.stopPropagation();
            closeAssignStaffModal();
        }
        if (viewImageModal && event.target === viewImageModal) {
            event.stopPropagation();
            closeImageViewModal();
        }
    });
    
    (async function init() {
        await fetchAllComplaints();
        await fetchDashboardStats();
    })();
}