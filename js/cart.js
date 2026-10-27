const urlBE = "https://booking-management-backend-kdwt.onrender.com";
// const urlBE = "http://localhost:8080";

const tbody = document.querySelector("tbody");
const modalEl = document.getElementById("productModal");
const paginationEl = document.getElementById("pagination");

let editMode = false;


function formatNumber(num) {
    if (num === undefined || num === null || isNaN(num)) {
        return "0";
    }
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

document.addEventListener("DOMContentLoaded", async () => {
    if (paginationEl) paginationEl.classList.add("d-none");

    try {
        document.getElementById("tbody").classList.add("d-none");
        await openModal();
        await loadProducts(0); // Mặc định tải trang 0
    } catch (error) {
        console.error("Lỗi khi tải sản phẩm:", error);
    }
});

function addButton() {

}

// Chọn hoặc lắng nghe sự kiện click chung trên tbody
tbody.addEventListener("click", (e) => {
    const row = e.target.closest("tr");
    if (!row || row.id === "row-product-template") return;

    const deleteBtn = e.target.closest(".product-btn-delete");
    if (deleteBtn) {
        e.stopPropagation();
        const id = row.querySelector(".product-id").innerText;
        deleteButton(id, row);
        return;
    }

    const addBtn = e.target.closest(".product-btn-add");
    if (addBtn) {
        e.stopPropagation();
        const id = row.querySelector(".product-id").innerText;
        addButton(id, row);
        return;
    }

    removeActiveRow();
    row.classList.add("active-tr");
});

// Giỏ hàng
let cart = JSON.parse(localStorage.getItem("cart")) || [];

// Phân trang
async function renderPagination(totalPages, currentPage) {
    const pagination = document.querySelector(".pagination");
    if (!pagination) return;

    let html = "";

    html = `
        <li class="page-item">
            <a class="page-link" href="#" aria-label="First" data-page="0">
                <span aria-hidden="true">&laquo;</span>
            </a>
        </li>
    `;

    for (let p = 0; p < totalPages; p++) {
        html += `
            <li class="page-item ${p === currentPage ? "active" : ""}">
                <a class="page-link" href="#" data-page="${p}">${p + 1}</a>
            </li>
        `;
    }

    html += `
        <li class="page-item">
            <a class="page-link" href="#" aria-label="Last" data-page="${totalPages - 1}">
                <span aria-hidden="true">&raquo;</span>
            </a>
        </li>
    `;

    pagination.innerHTML = html;
    if (paginationEl) paginationEl.classList.remove("d-none");
}

// Chuyển trang khi bấm nút phân trang
document.addEventListener("click", async (e) => {
    const link = e.target.closest(".page-link");
    if (!link) return;

    e.preventDefault();
    const page = Number(link.dataset.page);

    removeActiveRow();
    await loadProducts(page);
});


// Lấy danh sách sản phẩm
async function loadProducts(page = 0, size = 10) {
    console.log("Giỏ hàng hiện tại:", cart);
    document.getElementById("info-search").innerText = ``;

    try {
        if (paginationEl) paginationEl.classList.add("d-none");
        document.getElementById("tbody").classList.add("d-none");
        await openModal();
        document.getElementById("info").innerText = "";

        let accessToken = localStorage.getItem('accessToken');
        
        orderId = Number(localStorage.getItem('orderId')) || 0;
        
        const resProduct = await fetch(`${urlBE}/orders/products?orderId=${orderId}&page=${page}&size=${size}`, {
            method: "GET",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (resProduct.status === 403) {
            transPage("forbiden.html");
            return;
        }
        if (!resProduct.ok) {
            throw new Error(`Lỗi khi tải đơn ID: ${orderId}`);
        }

        const responseData = await resProduct.json();
        clearProducts();

        const productsList = Array.isArray(responseData) ? responseData : (responseData.content || []);

        if (!productsList || productsList.length == 0) {
            document.getElementById("info-search").innerText = `Không tìm thấy sản phẩm`;
            if (paginationEl) paginationEl.classList.add("d-none");
            return;
        }

        await renderProducts(productsList);

        if (responseData.totalPages !== undefined) {
            renderPagination(responseData.totalPages, page);
        } else {
            const pagination = document.querySelector(".pagination");
            if (pagination) pagination.innerHTML = "";
            if (paginationEl) paginationEl.classList.add("d-none");
        }
        
        console.log("Thông tin chi tiết:", productsList);

    } catch (error) {
        console.error("Có lỗi xảy ra:", error);
    } finally {
        await closeModal();
        document.getElementById("tbody").classList.remove("d-none");
    }
}

let isDeleting = false;

// Xóa sản phẩm
async function deleteProduct(id, row) {
    if (isDeleting) return;
    isDeleting = true;

    if (paginationEl) paginationEl.classList.add("d-none");
    document.getElementById("tbody").classList.add("d-none");
    await openModal();

    try {
        const targetId = String(id).trim();
        cart = cart.filter(item => String(item.id).trim() !== targetId);
        localStorage.setItem("cart", JSON.stringify(cart));

        let accessToken = localStorage.getItem('accessToken');
        const response = await fetch(`${urlBE}/orderDetails/${id}`, {
            method: "DELETE",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.status === 403) {
            transPage("forbiden.html");
            return;
        }
        if (!response.ok) throw new Error(`Xóa thất bại: ${response.status}`);

        const activePageLink = document.querySelector(".pagination .page-item.active .page-link");
        const currentPage = activePageLink ? Number(activePageLink.dataset.page) : 0;
        await loadProducts(currentPage);

    } catch (error) {
        console.error("Lỗi xóa:", error);
    } finally {
        await closeModal();
        document.getElementById("tbody").classList.remove("d-none");
        isDeleting = false;
    }
}

function deleteButton(id, row) {
    showInfoModal(
        "Bạn có chắc chắn muốn xóa sản phẩm này không?",
        "Huỷ",
        "OK",
        async () => {
            await deleteProduct(id, row);
        }
    );
}

let orderId = Number(JSON.parse(localStorage.getItem("orderId"))) || 0;


function confirmCart() {
    showInfoModal(
        "Bạn có chắc chắn muốn mua các sản phẩm này?",
        "Huỷ",
        "OK",
        async () => {
            await addButton2();
        }
    );
}

// Nút xác nhận
async function addButton2() {
    try {
        const userObj = JSON.parse(localStorage.getItem("user"));
        const customerId = userObj?.id || "";

        const orderData = {
            customerId: customerId,
            status: "done",
            orderDate: new Date(),
            shippedDate: new Date(),
            shippingFee: 0,
            paymentMethod: "none"
        }

        let accessToken = localStorage.getItem('accessToken');
        let response = await fetch(`${urlBE}/orders/${orderId}`, {
            method: "PUT",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderData)
        });

        if (response.status === 403) {
            transPage("forbiden.html");
            return;
        }
        if (!response.ok) throw new Error(`Sửa thất bại: ${response.status}`);

        showInfoModal("Xác nhận mua thành công", "OK");

    } catch (error) {
        console.error("Lỗi xác nhận:", error);
    }
}

// Hiển thị sản phẩm vào Table
async function renderProducts(products) {
    const template = document.getElementById("row-product-template");

    products.forEach(product => {
        const row = template.cloneNode(true);
        row.removeAttribute("id");
        row.style.display = "";

        row.querySelector(".product-id").textContent = product.id;
        row.querySelector(".product-id").style.display = "none";

        row.querySelector(".product-name").textContent = product.name;
        row.querySelector(".product-category").textContent = product.category;
        row.querySelector(".product-unit-price").textContent = formatNumber(product.price);

        const img = row.querySelector(".product-img");
        if (img) img.src = product.img;

        tbody.appendChild(row);
    });
}

// Cập nhật lại các cell trên một Row
function updateRowUI(row, productData) {
    row.querySelector(".product-name").textContent = productData.name;
    row.querySelector(".product-category").textContent = productData.category;
    row.querySelector(".product-unit-price").textContent = productData.unitPrice;

    const img = row.querySelector(".product-img");
    if (img) img.src = productData.img;
}

// Xóa bảng
function clearProducts() {
    document
        .querySelectorAll("tbody tr:not(#row-product-template)")
        .forEach(row => row.remove());
}

// Loại bỏ class active trên dòng
function removeActiveRow() {
    const row = tbody.querySelector(".active-tr");
    if (row) row.classList.remove("active-tr");
}