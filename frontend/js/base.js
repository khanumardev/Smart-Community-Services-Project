const API_BASE_URL = 'http://127.0.0.1:5000/api';

async function authFetch(url, options = {}) {
    const token = localStorage.getItem('access_token');
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(`${API_BASE_URL}${url}`, {
        ...options,
        headers
    });
    
    if (response.status === 401) {
        localStorage.removeItem('access_token');
        localStorage.removeItem('citizenUser');
        localStorage.removeItem('adminUser');
        window.location.href = 'citizen-login.html';
        return null;
    }
    
    return response;
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
}

function formatDateTime(dateString) {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getStatusBadgeClass(status) {
    switch(status) {
        case 'Pending': return 'status-pending';
        case 'In-Progress': return 'status-progress';
        case 'Resolved': return 'status-resolved';
        default: return 'status-pending';
    }
}

const departmentList = ['Sanitation', 'Electricity', 'Water', 'Roads', 'General'];

const categoryToDepartment = {
    "Garbage": "Sanitation",
    "Streetlight": "Electricity",
    "Water Leakage": "Water",
    "Road Damage": "Roads",
    "Other": "General"
};

function getSuggestedDepartment(category) {
    return categoryToDepartment[category] || "General";
}

async function fetchStaffMembers(department = null) {
    try {
        let url = '/admin/staff';
        if (department) {
            url += `?department=${encodeURIComponent(department)}`;
        }
        const response = await authFetch(url);
        if (response && response.ok) {
            const data = await response.json();
            return data.staff || [];
        }
    } catch (error) {
        console.error('Error fetching staff:', error);
    }
    return [];
}

async function addStaffMember(staffData) {
    try {
        const response = await authFetch('/admin/staff', {
            method: 'POST',
            body: JSON.stringify(staffData)
        });
        if (response && response.ok) {
            const data = await response.json();
            return { success: true, staff: data.staff };
        } else if (response) {
            const error = await response.json();
            return { success: false, error: error.error };
        }
    } catch (error) {
        console.error('Error adding staff:', error);
        return { success: false, error: error.message };
    }
    return { success: false, error: 'Unknown error' };
}

async function updateStaffMember(staffId, staffData) {
    try {
        const response = await authFetch(`/admin/staff/${staffId}`, {
            method: 'PUT',
            body: JSON.stringify(staffData)
        });
        if (response && response.ok) {
            const data = await response.json();
            return { success: true, staff: data.staff };
        } else if (response) {
            const error = await response.json();
            return { success: false, error: error.error };
        }
    } catch (error) {
        console.error('Error updating staff:', error);
        return { success: false, error: error.message };
    }
    return { success: false, error: 'Unknown error' };
}

async function deleteStaffMember(staffId) {
    try {
        const response = await authFetch(`/admin/staff/${staffId}`, {
            method: 'DELETE'
        });
        if (response && response.ok) {
            return { success: true };
        } else if (response) {
            const error = await response.json();
            return { success: false, error: error.error };
        }
    } catch (error) {
        console.error('Error deleting staff:', error);
        return { success: false, error: error.message };
    }
    return { success: false, error: 'Unknown error' };
}

async function updateStaffDropdown(department) {
    const staffSelect = document.getElementById('staffSelect');
    if (!staffSelect) return;
    
    if (!department) {
        staffSelect.innerHTML = '<option value="">First select a department</option>';
        return;
    }
    
    const staffList = await fetchStaffMembers(department);
    if (staffList.length === 0) {
        staffSelect.innerHTML = '<option value="">No staff available in this department</option>';
        return;
    }
    
    staffSelect.innerHTML = '<option value="">Select staff member</option>' + 
        staffList.map(staff => `<option value="${staff.id}" data-name="${staff.name}" data-position="${staff.position}" data-phone="${staff.phone}">${staff.name} - ${staff.position}</option>`).join('');
}