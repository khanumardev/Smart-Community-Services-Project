if (document.getElementById('citizenRegisterForm')) {
    document.getElementById('citizenRegisterForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const fullName = document.getElementById('regFullName').value.trim();
        const email = document.getElementById('regEmail').value.trim().toLowerCase();
        const phone = document.getElementById('regPhone').value.trim();
        const password = document.getElementById('regPassword').value;
        const confirmPassword = document.getElementById('regConfirmPassword').value;
        const registerError = document.getElementById('registerError');
        const registerSuccess = document.getElementById('registerSuccess');
        const registerBtn = document.querySelector('#citizenRegisterForm button[type="submit"]');
        
        if (fullName.length < 2) {
            registerError.innerText = '❌ Please enter a valid full name';
            return;
        }
        
        if (email.length < 4) {
            registerError.innerText = '❌ Username must be at least 4 characters';
            return;
        }
        
        if (password.length < 6) {
            registerError.innerText = '❌ Password must be at least 6 characters';
            return;
        }
        
        if (password !== confirmPassword) {
            registerError.innerText = '❌ Passwords do not match';
            return;
        }
        
        registerBtn.disabled = true;
        registerBtn.textContent = 'Creating account...';
        
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ full_name: fullName, email, phone, password })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                registerError.innerText = '';
                registerSuccess.innerHTML = '✅ Account created successfully! Redirecting to login...';
                setTimeout(() => {
                    window.location.href = 'citizen-login.html';
                }, 2000);
            } else {
                registerError.innerText = data.error || '❌ Registration failed';
                registerSuccess.innerHTML = '';
            }
        } catch (error) {
            console.error('Registration error:', error);
            registerError.innerText = '❌ Connection error. Make sure the backend server is running on port 5000';
            registerSuccess.innerHTML = '';
        } finally {
            registerBtn.disabled = false;
            registerBtn.textContent = 'Register';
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