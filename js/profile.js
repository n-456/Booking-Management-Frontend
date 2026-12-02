 let urlBE = "https://booking-management-backend-kdwt.onrender.com"
//let urlBE = "http://localhost:8080";

const form = document.querySelector('form');

function parseJwtPayload(token) {
    try {
        if (!token || !token.includes(".")) return null;
        const base64Url = token.split(".")[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const jsonPayload = decodeURIComponent(
            atob(base64)
                .split("")
                .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
                .join("")
        );
        return JSON.parse(jsonPayload);
    } catch {
        return null;
    }
}

async function getCustomerId(accessToken) {
    // 1. Lấy từ localStorage.user nếu có
    const storedUser = JSON.parse(localStorage.getItem("user") || "null");
    if (storedUser?.id) {
        return storedUser.id;
    }

    // 2. Thử lấy từ payload của JWT accessToken (nếu backend có nhúng id)
    const payload = parseJwtPayload(accessToken);
    const tokenId = payload?.id ?? payload?.userId ?? payload?.customerId;
    if (tokenId) {
        return tokenId;
    }

    // 3. Fallback: gọi API lấy thông tin user hiện tại nếu backend có hỗ trợ
    // Đổi "/customers/me" thành endpoint thực tế của backend bạn nếu có
    try {
        const meRes = await fetch(`${urlBE}/customers/me`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            }
        });
        if (meRes.ok) {
            const meData = await meRes.json();
            if (meData?.id) {
                localStorage.setItem("user", JSON.stringify(meData));
                return meData.id;
            }
        }
    } catch (e) {
        console.warn("Không gọi được endpoint lấy user hiện tại:", e);
    }

    return null;
}
////

form.addEventListener('submit', e => {
    e.preventDefault();

    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    form.classList.remove('was-validated');
    submitForm();
});

document.addEventListener("DOMContentLoaded", () => { info(); })

function submitForm() {

    const customerData = {
        name: document.getElementById("name").value,
        phone: document.getElementById("phone").value,
        email: document.getElementById("email").value,
        pass: document.getElementById("pwd").value
    };

    updateCustomer(customerData);

}


//async function updateCustomer(customerData) {
//
//    $('#load').show();
//    let id = JSON.parse(localStorage.getItem("user")).id;
//
//    try {
//        let accessToken = localStorage.getItem('accessToken');
//        const response = await fetch(`${urlBE}/customers/${id}`, {
//            method: "PUT",
//            headers: {
//                'Authorization': `Bearer ${accessToken}`,
//                'Content-Type': 'application/json'
//            },
//            body: JSON.stringify(customerData),
//
//        });
//
//        if (!response.ok) {
//            throw new Error(`Sửa thất bại: ${response.status}`);
//        }
//
//        const newCustomer = await response.json();
//
//        console.log("Sửa thành công: ", newCustomer);
//
//        alert("Sửa thông tin thành công");
//
//        localStorage.setItem("user", JSON.stringify(newCustomer));
//
//    } catch (error) {
//        console.error("Lỗi: ", error);
//    }
//
//}

async function updateCustomer(customerData) {
    $("#load").show();

    try {
        const accessToken = localStorage.getItem("accessToken");
        if (!accessToken) {
            throw new Error("Thiếu accessToken");
        }

        const id = await getCustomerId(accessToken);
        if (!id) {
            throw new Error("Không tìm thấy ID khách hàng");
        }

        const response = await fetch(`${urlBE}/customers/${id}`, {
            method: "PUT",
            headers: {
                "Authorization": `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(customerData)
        });

        if (!response.ok) {
            throw new Error(`Sửa thất bại: ${response.status}`);
        }

        const newCustomer = await response.json();
        console.log("Sửa thành công: ", newCustomer);
        alert("Sửa thông tin thành công");
        localStorage.setItem("user", JSON.stringify(newCustomer));
    } catch (error) {
        console.error("Lỗi: ", error);
        alert(error.message || "Có lỗi xảy ra khi cập nhật");
    } finally {
        $("#load").hide();
    }
}

//async function info() {
//    try {
//        let id = JSON.parse(localStorage.getItem("user")).id;
//        let accessToken = localStorage.getItem('accessToken');
//        const response = await fetch(`${urlBE}/customers/${id}`, {
//            method: "GET",
//            headers: {
//                'Authorization': `Bearer ${accessToken}`,
//                'Content-Type': 'application/json'
//            }
//        });
//
//        if (!response.ok) {
//            alert("Lỗi không lấy được thông tin");
//        } else {
//            const currentCustomer = await response.json();
//            document.getElementById("idNumber").value = currentCustomer.id;
//            document.getElementById("name").value = currentCustomer.name;
//            document.getElementById("phone").value = currentCustomer.phone;
//            document.getElementById("email").value = currentCustomer.email;
//            document.getElementById("pwd").value = currentCustomer.pass;
//            console.log(currentCustomer);
//        }
//
//    } catch (error) {
//        console.error("Lỗi: ", error);
//    }
//
//}

async function info() {
    try {
        const accessToken = localStorage.getItem("accessToken");
        if (!accessToken) {
            alert("Chưa có accessToken");
            return;
        }

        const id = await getCustomerId(accessToken);
        if (!id) {
            alert("Không xác định được ID khách hàng từ localStorage hoặc token");
            return;
        }

        const response = await fetch(`${urlBE}/customers/${id}`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            }
        });

        if (!response.ok) {
            alert("Lỗi không lấy được thông tin");
            return;
        }

        const currentCustomer = await response.json();
        localStorage.setItem("user", JSON.stringify(currentCustomer)); // Lưu lại để lần sau dùng luôn

        document.getElementById("idNumber").value = currentCustomer.id ?? "";
        document.getElementById("name").value = currentCustomer.name ?? "";
        document.getElementById("phone").value = currentCustomer.phone ?? "";
        document.getElementById("email").value = currentCustomer.email ?? "";
        document.getElementById("pwd").value = currentCustomer.pass ?? "";
        console.log(currentCustomer);
    } catch (error) {
        console.error("Lỗi: ", error);
    }
}
