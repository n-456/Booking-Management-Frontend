 let urlBE = "https://booking-management-backend-kdwt.onrender.com"
//let urlBE = "http://localhost:8080"

document.getElementById("signin-form").addEventListener(
    "submit",
    event => {
        event.preventDefault();

        const customerData = {
            username: document.getElementById("name").value,
            password: document.getElementById("pwd").value
        };

        sign_in(customerData);
    }
)

async function sign_in(customerData) {

    $('#load').show();

    await openModal();
    localStorage.removeItem("user");
    localStorage.removeItem("orderId");


    const form = document.querySelector('form');

    try {
        const response = await fetch(`${urlBE}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(customerData)
        })

        if (!response.ok) {
            showInfoModal("Sai tên đăng nhập hoặc mật khẩu", "OK");
            form.reset();
            await closeModal();
        } else {
            let token = await response.json();
            form.reset();
            localStorage.setItem("accessToken", (token.accessToken));

            await closeModal();
            transPage(appUrl("index.html"));
        }

    } catch (error) {
        console.error("Lỗi: ", error);
    }

}
