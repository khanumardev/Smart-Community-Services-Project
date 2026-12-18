if (document.getElementById('adminLoginForm')) {
    document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('adminEmail').value.trim().toLowerCase();
        const password = document.getElementById('adminPassword').value;
        const loginError = document.getElementById('adminLoginError');
        const loginBtn = document.querySelector('#adminLoginForm button[type="submit"]');
        
        loginBtn.disabled = true;
        loginBtn.textContent = 'Logging in...';
        
        try {
            const response = await fetch(`${API_BASE_URL}/auth/admin-login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                localStorage.setItem('access_token', data.access_token);
                localStorage.setItem('adminUser', JSON.stringify(data.admin));
                window.location.href = 'admin-dashboard.html';
            } else {
                loginError.innerText = data.error || '❌ Invalid admin credentials';
            }
        } catch (error) {
            console.error('Admin login error:', error);
            loginError.innerText = '❌ Connection error. Make sure the backend server is running on port 5000';
        } finally {
            loginBtn.disabled = false;
            loginBtn.textContent = 'Access Dashboard';
        }
    });
}

document.querySelectorAll('.toggle-password').forEach(icon => {
    icon.addEventListener('click', function() {
        const targetId = this.getAttribute('data-target');
        const passwordInput = document.getElementById(targetId);
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            this.classList.remove('fa-eye-slash');
            this.classList.add('fa-eye');
        } else {
            passwordInput.type = 'password';
            this.classList.remove('fa-eye');
            this.classList.add('fa-eye-slash');
        }
    });
});