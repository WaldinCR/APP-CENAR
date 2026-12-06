const PAGE_SIZE = 20;
const PAGE_WINDOW = 2;

function getRequestedPage(value) {
    const page = Number.parseInt(value, 10);

    return Number.isInteger(page) && page > 0 ? page : 1;
}

// Ajusta la página al rango existente y arma los enlaces para la vista
function paginate(requestedPage, total, baseUrl, pageSize = PAGE_SIZE) {
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(getRequestedPage(requestedPage), totalPages);
    const separator = baseUrl.includes('?') ? '&' : '?';
    const urlFor = number => `${baseUrl}${separator}page=${number}`;

    const pages = [];
    const first = Math.max(1, page - PAGE_WINDOW);
    const last = Math.min(totalPages, page + PAGE_WINDOW);

    for (let number = first; number <= last; number++) {
        pages.push({ number, url: urlFor(number), active: number === page });
    }

    return {
        skip: (page - 1) * pageSize,
        limit: pageSize,
        view: {
            page,
            totalPages,
            total,
            show: totalPages > 1,
            pages,
            prevUrl: page > 1 ? urlFor(page - 1) : null,
            nextUrl: page < totalPages ? urlFor(page + 1) : null
        }
    };
}

module.exports = {
    PAGE_SIZE,
    getRequestedPage,
    paginate
};
