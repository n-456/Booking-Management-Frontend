let urlBE = "https://booking-management-backend-kdwt.onrender.com"
//let urlBE = "http://localhost:8080";

const form = document.querySelector('form');


form.addEventListener('submit', e => {
    e.preventDefault();

    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    form.classList.remove('was-validated');
    submitForm();
});



function submitForm() {

    const customerData = {
        username: document.getElementById("name").value,
        // phone: document.getElementById("phone").value,
        // email: document.getElementById("email").value,
        password: document.getElementById("pwd").value
    };

    addCustomer(customerData);

}


async function addCustomer(customerData) {

    $('#load').show();

    await openModal();
    localStorage.removeItem("user");
    localStorage.removeItem("orderId");



    try {
        const response = await fetch(`${urlBE}/api/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(customerData),

        });

        if (!response.ok) {
            throw new Error(`Thêm thất bại: ${response.status}`);
        }

        const responseLogin = await fetch(`${urlBE}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(customerData)
        })

        let token = responseLogin;

        console.log("Thêm thành công: ", token);
        form.reset();
        localStorage.setItem("token", JSON.stringify(token));
        await closeModal();
        transPage(appUrl("component/sign_in.html"));

    } catch (error) {
        console.error("Lỗi: ", error);
    }

}