const urlBE = "https://booking-management-backend-kdwt.onrender.com";
// const urlBE = "http://localhost:8080";

const tbody = document.querySelector("tbody");
const modalEl = document.getElementById("productModal");

let editMode = false;


function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

document.addEventListener("DOMContentLoaded", async () => {
    try {
        document.getElementById("tbody").classList.add("d-none");
        await openModal();
        await loadProducts();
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

// Lấy danh sách sản phẩm
async function loadProducts() {
    console.log("Giỏ hàng hiện tại:", cart);

    try {
        document.getElementById("tbody").classList.add("d-none");
        await openModal();
        document.getElementById("info").innerText = "";

        // Kiểm tra nếu giỏ hàng trống
        if (!cart || cart.length === 0) {
            clearProducts();
            document.getElementById("info-search").innerText = `Giỏ hàng trống`;
            return;
        }

        // Duyệt qua mảng cart (chứa orderDetailId) để lấy thông tin
        const promises = cart.map(async (item) => {
            // Fetch qua orderDetail để lấy productId
            const resOrderDetail = await fetch(`${urlBE}/orderDetails/${item.id}`);
            if (!resOrderDetail.ok) {
                throw new Error(`Lỗi khi tải đơn hàng chi tiết ID: ${item.id}`);
            }
            const orderDetail = await resOrderDetail.json();
            const productId = orderDetail.productId;

            // Dùng productId vừa lấy được để fetch thông tin sản phẩm
            const resProduct = await fetch(`${urlBE}/products/${productId}`);
            if (!resProduct.ok) {
                throw new Error(`Lỗi khi tải sản phẩm ID: ${productId}`);
            }
            const product = await resProduct.json();

            // Trả về thông tin sản phẩm, nhưng giữ orderDetailId để hiển thị lên bảng
            return {
                ...product,
                orderDetailId: item.id,
                num: item.num
            };
        });

        // Đợi tất cả các request hoàn tất
        const productsData = await Promise.all(promises);

        clearProducts();

        const productsList = productsData.content !== undefined ? productsData.content : productsData;

        if (!productsList || productsList.length == 0) {
            document.getElementById("info-search").innerText = `Không tìm thấy sản phẩm`;
            return;
        }

        await renderProducts(productsList);
        console.log("Thông tin chi tiết kèm số lượng:", productsData);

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

    document.getElementById("tbody").classList.add("d-none");
    await openModal();

    try {
        const targetId = String(id).trim();
        cart = cart.filter(item => String(item.id).trim() !== targetId);
        localStorage.setItem("cart", JSON.stringify(cart));

        const response = await fetch(`${urlBE}/orderDetails/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) throw new Error(`Xóa thất bại: ${response.status}`);

        await loadProducts();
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

        let response = await fetch(`${urlBE}/orders/${orderId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(orderData)
        });

        if (!response.ok) throw new Error(`Sửa thất bại: ${response.status}`);

        showInfoModal("Xác nhận mua thành công","OK");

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

        row.querySelector(".product-id").textContent = product.orderDetailId;
        row.querySelector(".product-id").style.display = "none";

        row.querySelector(".product-name").textContent = product.name;
        row.querySelector(".product-category").textContent = product.category;
        row.querySelector(".product-unit-price").textContent = formatNumber(product.unitPrice);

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