"use strict";

document.addEventListener("DOMContentLoaded", async () => {
    const navigation = document.getElementById("wiki-navigation");
    const reader = document.getElementById("wiki-document");
    const search = document.getElementById("wiki-search");
    const printButton = document.getElementById("wiki-print");
    const pdfButton = document.getElementById("wiki-pdf");

    let pages = [];
    let active = "";
    let requestId = 0;

    const slug = file => file.replace(/\.md$/i, "");

    function renderNavigation() {
        const query = search.value.toLowerCase().trim();

        navigation.replaceChildren();

        for (const page of pages) {
            if (!page.title.toLowerCase().includes(query)) {
                continue;
            }

            const link = document.createElement("a");

            link.textContent = page.title;
            link.href = "#page=" + encodeURIComponent(slug(page.file));

            if (page.file === active) {
                link.setAttribute("aria-current", "page");
            }

            navigation.appendChild(link);
        }

        if (!navigation.children.length) {
            navigation.textContent = "No matching documents.";
        }
    }

    async function openDocument() {
        const id = ++requestId;

        printButton.disabled = true;
        pdfButton.disabled = true;

        const requested = new URLSearchParams(
            location.hash.slice(1)
        ).get("page") || "Home";

        const page = pages.find(
            item => slug(item.file) === slug(requested)
        );

        if (!page) {
            reader.textContent = "Document not found.";
            return;
        }

        active = page.file;
        renderNavigation();

        reader.textContent = "Loading document...";

        try {
            const path = page.file
                .replace(/\.md$/i, ".html")
                .split("/")
                .map(encodeURIComponent)
                .join("/");

            const response = await fetch(
                "wiki-content/" + path,
                { cache: "no-cache" }
            );

            if (!response.ok) {
                throw new Error("Document unavailable.");
            }

            const html = await response.text();

            if (id !== requestId) {
                return;
            }

            reader.innerHTML = html;

            document.title =
                page.title + " | GR Studios AI Wiki";

            printButton.disabled = false;
            pdfButton.disabled = false;

        } catch (error) {
            if (id === requestId) {
                reader.textContent = error.message;
            }
        }
    }

    search.addEventListener("input", renderNavigation);

    printButton.addEventListener("click", () => window.print());
    pdfButton.addEventListener("click", () => window.print());

    window.addEventListener("hashchange", openDocument);

    try {
        const response = await fetch(
            "wiki-content/index.json",
            { cache: "no-cache" }
        );

        if (!response.ok) {
            throw new Error("Wiki index unavailable.");
        }

        pages = await response.json();
        document.getElementById("wiki-page-count").textContent = pages.length;

        pages.sort((a, b) => {
            if (a.file === b.file) return 0;
            if (a.file === "Home.md") return -1;
            if (b.file === "Home.md") return 1;
            return a.title.localeCompare(b.title);
        });

        renderNavigation();
        await openDocument();

    } catch (error) {
        reader.textContent =
            "Wiki synchronization required: " + error.message;
    }
});