// let urlBE = "https://booking-management-backend-kdwt.onrender.com";
let urlBE = "http://localhost:8080";


let accessToken = localStorage.getItem('accessToken');

// Định nghĩa hàm kiểm tra trạng thái đăng nhập
function checkLoginState() {
    const token = localStorage.getItem("accessToken");
    const dropdown1 = document.getElementById("dropdown_1");
    const dropdown2 = document.getElementById("dropdown_2");

    if (!dropdown1 || !dropdown2) {
        setTimeout(checkLoginState, 50);
        return;
    }

    if (!token || token === "") {
        // Chưa đăng nhập
        console.log("chưa đăng nhập");
        dropdown1?.classList.remove("d-none");
        dropdown2?.classList.add("d-none");
    } else {
        // Đã đăng nhập
        dropdown2?.classList.remove("d-none");
        dropdown1?.classList.add("d-none");
    }
}

document.addEventListener("DOMContentLoaded", () => {
    checkLoginState();
    getLastestProduct();
});

async function getLastestProduct() {
    let accessToken = localStorage.getItem('accessToken');
    const response = await fetch(`${urlBE}/products/lastest`, {
        method: "GET",
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
        }
    });
    const product = await response.json();
    const img = document.getElementById("lastest-product");
    console.log(img);
        if (img) img.src = product.img;
    document.getElementById("lastest-title").innerText = product.name;
    document.getElementById("lastest-price").innerText = `${formatNumber1(product.unitPrice)} đ`;
    document.getElementById("lastest-btn").addEventListener("click",()=>{
        addButton(product.id);
    })
}

function formatNumber1(num) {
    if (num === undefined || num === null || isNaN(num)) {
        return "0";
    }
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}