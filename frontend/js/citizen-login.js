if (document.getElementById('citizenLoginForm')) {
    document.getElementById('citizenLoginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('citizenEmail').value.trim().toLowerCase();
        const password = document.getElementById('citizenPassword').value;
        const loginError = document.getElementById('loginError');
        const loginBtn = document.querySelector('#citizenLoginForm button[type="submit"]');
        
        loginBtn.disabled = true;
        loginBtn.textContent = 'Logging in...';
        
        try {
            const response = await fetch(`${API_BASE_URL}/auth/citizen-login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                localStorage.setItem('access_token', data.access_token);
                localStorage.setItem('citizenUser', JSON.stringify(data.user));
                window.location.href = 'citizen-dashboard.html';
            } else {
                loginError.innerText = data.error || '❌ Invalid username or password';
            }
        } catch (error) {
            console.error('Login error:', error);
            loginError.innerText = '❌ Connection error. Make sure the backend server is running on port 5000';
        } finally {
            loginBtn.disabled = false;
            loginBtn.textContent = 'Login to Citizen Portal';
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