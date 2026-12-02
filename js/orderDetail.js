// let urlBE = "https://booking-management-backend-kdwt.onrender.com";
// let urlBE = "http://localhost:8080";

const form = document.querySelector("#orderDetail-form");
const search = document.querySelector("#search");
const tbody = document.querySelector("tbody");
const modalEl = document.getElementById("orderDetailModal");
const paginationEl = document.getElementById("pagination");

const orderDetailArray = [];

let editMode = false;

function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatDiscount(d) {
    return `${d} %`;
}

function reverseFormatDiscount(dStr) {
    return dStr.substring(0, dStr.length - 2);
}


//document.addEventListener("DOMContentLoaded", async () => {
//    paginationEl.classList.add("d-none");
//
//    try {
//        document.getElementById("tbody").classList.add("d-none");
//        await openModal();
//
//        // Kiểm tra xem có lưu orderId nào từ trang danh sách đơn hàng truyền sang không
//        const savedOrderId = localStorage.getItem("selectedOrderId");
//        const searchInput = document.querySelector("#search input");
//
//        if (savedOrderId && searchInput) {
//            searchInput.value = savedOrderId;
//            // Xóa đi để lần sau truy cập trực tiếp không bị dính lại bộ lọc cũ
//            localStorage.removeItem("selectedOrderId");
//            await loadOrderDetails(0, savedOrderId);
//        } else {
//            await loadOrderDetails(0);
//        }
//
//    } catch (error) {
//        console.error("Lỗi khi tải chi tiết đơn hàng:", error);
//    }
//});
document.addEventListener("DOMContentLoaded", async () => {
    paginationEl.classList.add("d-none");

    try {
        document.getElementById("tbody").classList.add("d-none");
        await openModal();

        const savedOrderId = localStorage.getItem("selectedOrderId");
        const searchInput = document.querySelector("#search input");

        if (savedOrderId !== null && savedOrderId !== "") {

            searchInput.value = savedOrderId;

            await loadOrderDetails(0, savedOrderId);

            localStorage.removeItem("selectedOrderId");

        } else {
            await loadOrderDetails(0);
        }

    } catch (error) {
        console.error("Lỗi khi tải chi tiết đơn hàng:", error);
    }
});


// Chuyển trang khi bấm nút phân trang
document.addEventListener("click", async (e) => {
    const link = e.target.closest(".page-link");
    if (!link) return;

    e.preventDefault();
    const page = Number(link.dataset.page);

    removeActiveRow();
    const orderIdQuery = document.querySelector("#search input").value.trim();
    await loadOrderDetails(page, orderIdQuery);
});

// Chọn hoặc lắng nghe sự kiện click chung trên tbody
tbody.addEventListener("click", (e) => {
    const row = e.target.closest("tr");
    if (!row || row.id === "row-orderDetail-template") return;

//    const deleteBtn = e.target.closest(".orderDetail-btn-delete");
//    if (deleteBtn) {
//        e.stopPropagation();
//        const id = row.querySelector(".orderDetail-id").innerText;
//        deleteButton(id, row);
//        return;
//    }

    removeActiveRow();
    row.classList.add("active-tr");
});

// Bấm nút Tất cả chi tiết đơn hàng
document.getElementById("allOrderDetail").addEventListener("click", () => {
    document.querySelector("#search input").value = "";
    loadOrderDetails(0);
});

// Bấm nút mở modal Thêm chi tiết đơn hàng
document.getElementById("addOrderDetail").addEventListener("click", () => {
    editMode = false;
    form.reset();
    form.classList.remove("was-validated");
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
});

// Bấm nút mở modal Sửa chi tiết đơn hàng
document.getElementById("updateOrderDetail").addEventListener("click", (e) => {
    e.stopPropagation();
    const row = tbody.querySelector(".active-tr");

    if (!row) {
        showInfoModal("Vui lòng chọn đơn hàng cần sửa", "OK");
        return;
    }

    editMode = true;
    fillFormFromRow(row);
    form.classList.remove("was-validated");
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
});


// Submit Form
form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!form.checkValidity()) {
        form.classList.add("was-validated");
        return;
    }

    form.classList.remove("was-validated");
    const data = getFormData();

    if (editMode) {
        await updateOrderDetail(data);
    } else {
        await addOrderDetail(data);
    }
});



// Bấm nút search theo ID đơn hàng
search.addEventListener("submit", async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const searchInput = document.querySelector("#search input");
    const orderIdQuery = searchInput ? searchInput.value.trim() : "";
    
    removeActiveRow();
    await loadOrderDetails(0, orderIdQuery);
});


// Thêm chi tiét đơn hàng
async function addOrderDetail(orderDetailData) {
    paginationEl.classList.add("d-none");
    document.getElementById("tbody").classList.add("d-none");
    await openModal();

    try {
        let accessToken = localStorage.getItem('accessToken');
        // const response = await fetch(`${urlBE}/orderDetails`, {
        //     method: "POST",
        //     headers: {
        //         'Authorization': `Bearer ${accessToken}`,
        //         'Content-Type': 'application/json'
        //     },
        //     body: JSON.stringify(orderDetailData)
        // });

        let params = new URLSearchParams({
            orderId: orderDetailData.orderId,
            productId: orderDetailData.productId,
            quantity: orderDetailData.quantity,
            unitPrice: orderDetailData.unitPrice,
            discount: orderDetailData.discount
        });

        const response = await fetch(`${urlBE}/orderDetails?${params.toString()}`, {
            method: "POST",
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        if (response.status === 403) {
            transPage(appUrl("component/forbiden.html"));
            return;
        }
        if (!response.ok) throw new Error(`Thêm thất bại: ${response.status}`);

        const pageCount = document.querySelectorAll(".pagination .page-link").length;
        const targetPage = Math.max(pageCount - 2, 0);

        accessToken = localStorage.getItem('accessToken');
        const response2 = await fetch(`${urlBE}/orderDetails?page=${targetPage}`, {
            method: "GET",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });
        const data = await response2.json();
        if (data.numberOfElements != 0) {
            await loadOrderDetails(targetPage);
        } else {
            await loadOrderDetails(Math.max(pageCount - 3, 0));
        }

        // Đóng modal chứa form sau khi thêm thành công
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) {
            modalInstance.hide();
        }
    } catch (error) {
        console.error("Lỗi thêm:", error);
    } finally {
        await closeModal();
        paginationEl.classList.remove("d-none");
        document.getElementById("tbody").classList.remove("d-none");
    }
}

// Sửa chi tiết đơn hàng
async function updateOrderDetail(orderDetailData) {
    const row = tbody.querySelector(".active-tr");
    if (!row) {
        showInfoModal("Không tìm thấy chi tiết đơn hàng", "OK");
        return;
    }

    const id = row.querySelector(".orderDetail-id").innerText;
    paginationEl.classList.add("d-none");
    document.getElementById("tbody").classList.add("d-none");
    await openModal();

    try {
        let accessToken = localStorage.getItem('accessToken');
        const response = await fetch(`${urlBE}/orderDetails/${id}`, {
            method: "PUT",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderDetailData)
        });

        if (response.status === 403) {
            transPage(appUrl("component/forbiden.html"));
            return;
        }
        if (!response.ok) throw new Error(`Sửa thất bại: ${response.status}`);
        const activePageLink = document.querySelector(".pagination .page-item.active .page-link");
        const currentPage = activePageLink ? Number(activePageLink.dataset.page) : 0;

        const searchInput = document.querySelector("#search input");
        const orderIdQuery = searchInput ? searchInput.value.trim() : "";
        await loadOrderDetails(currentPage, orderIdQuery);

        // Đóng modal chứa form sau khi sửa thành công
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) {
            modalInstance.hide();
        }
    } catch (error) {
        console.error("Lỗi sửa:", error);
    } finally {
        await closeModal();
        paginationEl.classList.remove("d-none");
        document.getElementById("tbody").classList.remove("d-none");
    }
}

let isDeleting = false;

// Xóa chi tiết đơn hàng
async function deleteOrderDetail(id, row) {
    if (isDeleting) return;
    isDeleting = true;

    paginationEl.classList.add("d-none");
    document.getElementById("tbody").classList.add("d-none");
    await openModal();

    try {
        let accessToken = localStorage.getItem('accessToken');
        const response = await fetch(`${urlBE}/orderDetails/${id}`, {
            method: "DELETE",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.status === 403) {
            transPage(appUrl("component/forbiden.html"));
            return;
        }
        if (!response.ok) throw new Error(`Xóa thất bại: ${response.status}`);

        const activePageLink = document.querySelector(".pagination .page-item.active .page-link");
        const currentPage = activePageLink ? Number(activePageLink.dataset.page) : 0;
        
        const searchInput = document.querySelector("#search input");
        const orderIdQuery = searchInput ? searchInput.value.trim() : "";
        await loadOrderDetails(currentPage, orderIdQuery);
    } catch (error) {
        console.error("Lỗi xóa:", error);
    } finally {
        await closeModal();
        paginationEl.classList.remove("d-none");
        document.getElementById("tbody").classList.remove("d-none");
        isDeleting = false;
    }
}


//// Bấm nút Xóa chi tiết đơn hàng
//document.getElementById("deleteOrderDetail").addEventListener("click", () => {
//    const row = tbody.querySelector(".active-tr");
//    if (!row) {
//        showInfoModal("Vui lòng chọn chi tiết đơn hàng cần xóa", "OK");
//        return;
//    }
//
//    showInfoModal(
//        "Bạn có chắc chắn muốn xóa chi tiết đơn hàng này không?",
//        "Huỷ",
//        "OK",
//        async () => {
//            const id = row.querySelector(".orderDetail-id").innerText;
//            await deleteOrderDetail(id, row);
//        }
//    );
//});


function deleteButton(id, row) {
    showInfoModal(
        "Bạn có chắc chắn muốn xóa chi tiết đơn hàng này không?",
        "Huỷ",
        "OK",
        async () => {
            await deleteOrderDetail(id, row);
        }
    );
}

// Hiển thị đơn hàng vào Table
async function loadOrderDetails2(page, orderIdQuery = "") {
    document.getElementById("info-search").innerText = "";

    try {
        paginationEl.classList.add("d-none");
        document.getElementById("tbody").classList.add("d-none");
        await openModal();

        document.getElementById("info").innerText = "";

        let accessToken = localStorage.getItem('accessToken');
        
        let apiUrl = `${urlBE}/orderDetails?page=${page}`;
        if (orderIdQuery !== "") {
            apiUrl = `${urlBE}/orderDetails?page=${page}&orderId=${orderIdQuery}`;
        }

        const response = await fetch(apiUrl, {
            method: "GET",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });

        await closeModal();
        paginationEl.classList.remove("d-none");
        document.getElementById("tbody").classList.remove("d-none");

        if (response.status === 403) {
            transPage(appUrl("component/forbiden.html"));
            return;
        }
        if (!response.ok) throw new Error(`GET lỗi: ${response.status}`);

        const data = await response.json();

        clearOrderDetails();

        const orderDetailsList = data.content !== undefined ? data.content : data;

        if (!orderDetailsList || orderDetailsList.length == 0) {
            document.getElementById("info-search").innerText = `Không tìm thấy chi tiết đơn hàng với ID "${orderIdQuery}"`;
            paginationEl.classList.add("d-none");
            return;
        }

        orderDetailArray.length = 0;
        orderDetailArray.push(...orderDetailsList);
        renderOrderDetails(orderDetailsList);

        if (data.totalPages !== undefined) {
            renderPagination(data.totalPages, page);
        } else {
            const pagination = document.querySelector(".pagination");
            if (pagination) pagination.innerHTML = "";
        }
    } catch (error) {
        console.error("Lỗi load orderDetails:", error);
    }
}

//// Hiển thị đơn hàng vào Table
//async function loadOrderDetails(page, orderIdQuery = "") {
//    document.getElementById("info-search").innerText = "";
//
//    try {
//        paginationEl.classList.add("d-none");
//        document.getElementById("tbody").classList.add("d-none");
//        await openModal();
//
//        document.getElementById("info").innerText = "";
//
//        let accessToken = localStorage.getItem('accessToken');
//
//        let apiUrl = `${urlBE}/orders/products?page=${page}`;
//        if (orderIdQuery !== "") {
//            apiUrl = `${urlBE}/orders/products?page=${page}&orderId=${orderIdQuery}`;
//        }
//
//        const response = await fetch(apiUrl, {
//            method: "GET",
//            headers: {
//                'Authorization': `Bearer ${accessToken}`,
//                'Content-Type': 'application/json'
//            }
//        });
//
//        await closeModal();
//        paginationEl.classList.remove("d-none");
//        document.getElementById("tbody").classList.remove("d-none");
//
//        if (response.status === 403) {
//            transPage("forbiden.html");
//            return;
//        }
//        if (!response.ok) throw new Error(`GET lỗi: ${response.status}`);
//
//        const data = await response.json();
//
//        clearOrderDetails();
//
//        const orderDetailsList = data.content !== undefined ? data.content : data;
//
//        if (!orderDetailsList || orderDetailsList.length == 0) {
//            document.getElementById("info-search").innerText = `Không tìm thấy chi tiết đơn hàng với ID "${orderIdQuery}"`;
//            paginationEl.classList.add("d-none");
//            return;
//        }
//
//        orderDetailArray.length = 0;
//        orderDetailArray.push(...orderDetailsList);
//        renderOrderDetails(orderDetailsList);
//
//        if (data.totalPages !== undefined) {
//            renderPagination(data.totalPages, page);
//        } else {
//            const pagination = document.querySelector(".pagination");
//            if (pagination) pagination.innerHTML = "";
//        }
//    } catch (error) {
//        console.error("Lỗi load orderDetails:", error);
//    }
//}


async function loadOrderDetails(page, orderIdQuery = "") {
    document.getElementById("info-search").innerText = "";

    try {
        paginationEl.classList.add("d-none");
        document.getElementById("tbody").classList.add("d-none");
        await openModal();

        document.getElementById("info").innerText = "";

        const accessToken = localStorage.getItem("accessToken");

//        const params = new URLSearchParams({
//            page: page
//        });
//
//        if (orderIdQuery.trim() !== "") {
//            params.append("orderId", orderIdQuery.trim());
//        }
//
//        const apiUrl = `${urlBE}/orders/products?${params.toString()}`;

        const params = new URLSearchParams();

        params.append("page", page);

        if (orderIdQuery) {
            params.append("orderId", orderIdQuery);
        }

        const apiUrl = `${urlBE}/orders/products?${params.toString()}`;

        console.log("API gọi:", apiUrl);

        const response = await fetch(apiUrl, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            }
        });

        if (response.status === 403) {
            transPage(appUrl("component/forbiden.html"));
            return;
        }

        if (!response.ok) {
            throw new Error(`GET lỗi: ${response.status}`);
        }

        const data = await response.json();

        clearOrderDetails();

        const orderDetailsList =
            data.content !== undefined ? data.content : data;

        if (!orderDetailsList || orderDetailsList.length === 0) {
            document.getElementById("info-search").innerText =
                orderIdQuery
                    ? `Không tìm thấy chi tiết đơn hàng ID "${orderIdQuery}"`
                    : "Không tìm thấy chi tiết đơn hàng";

            paginationEl.classList.add("d-none");
            return;
        }

        orderDetailArray.length = 0;
        orderDetailArray.push(...orderDetailsList);

        renderOrderDetails(orderDetailsList);

        if (data.totalPages !== undefined) {
            renderPagination(data.totalPages, page);
        }

    } catch (error) {
        console.error("Lỗi load orderDetails:", error);
    } finally {
        await closeModal();
        document.getElementById("tbody").classList.remove("d-none");
    }
}


async function renderOrderDetails(orderDetails) {
    const template = document.getElementById("row-orderDetail-template");

    orderDetails.forEach(orderDetail => {
        const row = template.cloneNode(true);
        row.removeAttribute("id");
        row.style.display = "";

        row.querySelector(".orderDetail-id").textContent = orderDetail.id;
        row.querySelector(".orderDetail-id").style.display = "none";
        row.querySelector(".orderDetail-orderId").textContent = orderDetail.orderId;
        row.querySelector(".orderDetail-productId").textContent = orderDetail.productId;
        row.querySelector(".orderDetail-productId").style.display = "none";
        row.querySelector(".orderDetail-productName").textContent = orderDetail.name;
        row.querySelector(".orderDetail-category").textContent = orderDetail.category;
        row.querySelector(".orderDetail-quantity").textContent = formatNumber(orderDetail.quantity);
        row.querySelector(".orderDetail-unitPrice").textContent = formatNumber(orderDetail.price);
        row.querySelector(".orderDetail-discount").textContent = formatDiscount(orderDetail.discount);

        const img = row.querySelector(".orderDetail-img");
        if (img) img.src = orderDetail.img;

        tbody.appendChild(row);
    });
}


// Hiển thị các nút bấm phân trang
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
}


// Cập nhật lại các cell trên một Row
function updateRowUI(row, orderDetailData) {
    row.querySelector(".orderDetail-orderId").textContent = orderDetailData.orderId;
    row.querySelector(".orderDetail-productId").textContent = orderDetailData.productId;
    row.querySelector(".orderDetail-productName").textContent = orderDetailData.name;
    row.querySelector(".orderDetail-quantity").textContent = formatNumber(orderDetailData.quantity);
    row.querySelector(".orderDetail-unitPrice").textContent = formatNumber(orderDetailData.unitPrice);
    row.querySelector(".orderDetail-discount").textContent = formatDiscount(orderDetailData.discount);
}

// Xóa bảng
function clearOrderDetails() {
    document
        .querySelectorAll("tbody tr:not(#row-orderDetail-template)")
        .forEach(row => row.remove());
}

// Loại bỏ class active trên dòng
function removeActiveRow() {
    const row = tbody.querySelector(".active-tr");
    if (row) row.classList.remove("active-tr");
}

// Lấy dữ liệu từ Form
function getFormData() {
    return {
        orderId: document.getElementById("orderId").value,
        productId: document.getElementById("productId").value,
        quantity: document.getElementById("quantity").value,
        unitPrice: document.getElementById("unitPrice").value,
        discount: document.getElementById("discount").value
    };
}

// Đổ dữ liệu từ Row vào Form
function fillFormFromRow(row) {
    document.getElementById("orderId").value = row.querySelector(".orderDetail-orderId").innerText;
    document.getElementById("productId").value = row.querySelector(".orderDetail-productId").innerText;
    document.getElementById("quantity").value = row.querySelector(".orderDetail-quantity").innerText;
    document.getElementById("unitPrice").value = row.querySelector(".orderDetail-unitPrice").innerText;
    document.getElementById("discount").value = reverseFormatDiscount(row.querySelector(".orderDetail-discount").innerText);
}

// Sắp xếp tăng
function sortOrderDetails(criteria) {
    const listCopy = [...orderDetailArray];

    switch (criteria) {
        case 'orderId':
            listCopy.sort((a, b) => a.orderId - b.orderId);
            break;
        case 'productId':
            listCopy.sort((a, b) => a.productId - b.productId);
            break;
        case 'quantity':
            listCopy.sort((a, b) => Number(a.quantity) - Number(b.quantity));
            break;
        case 'unitPrice':
            listCopy.sort((a, b) => Number(a.price) - Number(b.price));
            break;
        case 'discount':
            listCopy.sort((a, b) => Number(a.discount) - Number(b.discount));
            break;
        default:
            listCopy.sort((a, b) => Number(a.id) - Number(b.id));
            break;
    }

    clearOrderDetails();
    renderOrderDetails(listCopy);
}

// Sắp xếp giảm
function sortDescendingOrderDetails(criteria) {
    const listCopy = [...orderDetailArray];

    switch (criteria) {
        case 'orderId':
            listCopy.sort((a, b) => b.orderId - a.orderId);
            break;
        case 'productId':
            listCopy.sort((a, b) => b.productId - a.productId);
            break;
        case 'quantity':
            listCopy.sort((a, b) => Number(b.quantity) - Number(a.quantity));
            break;
        case 'unitPrice':
            listCopy.sort((a, b) => Number(b.price) - Number(a.price));
            break;
        case 'discount':
            listCopy.sort((a, b) => Number(b.discount) - Number(a.discount));
            break;
        default:
            listCopy.sort((a, b) => Number(b.id) - Number(a.id));
            break;
    }

    clearOrderDetails();
    renderOrderDetails(listCopy);
}