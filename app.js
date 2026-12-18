/**
 * 美食小厨 - Recipe Tracker & Smart Ingredient Matcher
 */

// Generate colorful dish SVG Data URLs for standard demo recipes
function generateDishSVG(title, bgColor, iconText) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
        <rect width="600" height="400" fill="${bgColor}"/>
        <circle cx="300" cy="200" r="140" fill="#ffffff" opacity="0.15"/>
        <circle cx="300" cy="200" r="110" fill="#ffffff" opacity="0.25"/>
        <text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="70">${iconText}</text>
        <text x="50%" y="70%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="32" fill="#ffffff">${title}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// Initial Demo Data
const DEMO_RECIPES = [
    {
        id: "demo-1",
        name: "番茄炒鸡蛋",
        category: "家常菜",
        time: 10,
        ingredients: ["番茄", "鸡蛋", "葱", "盐", "糖"],
        photo: generateDishSVG("番茄炒鸡蛋", "#ef4444", "🍅🥚"),
        steps: "1. 番茄切块，鸡蛋打散加少许盐搅拌均匀。\n2. 锅中下油，油热后倒入蛋液炒熟碎开，盛出备用。\n3. 锅留底油，下葱花炒香，放入番茄块中火炒出红油。\n4. 加入少许白糖调味，倒入炒好的鸡蛋翻炒均匀即可出锅。"
    },
    {
        id: "demo-2",
        name: "酸辣土豆丝",
        category: "快手菜",
        time: 15,
        ingredients: ["土豆", "青椒", "干辣椒", "大蒜", "醋", "盐"],
        photo: generateDishSVG("酸辣土豆丝", "#eab308", "🥔🌶️"),
        steps: "1. 土豆去皮切细丝，用清水多淘洗几遍洗去淀粉。\n2. 青椒切丝，干辣椒切段，大蒜切片。\n3. 锅烧热倒油，下蒜片、干辣椒爆香。\n4. 倒入土豆丝和大火快炒，沿锅边淋入香醋，加青椒丝和盐翻炒均匀即可。"
    },
    {
        id: "demo-3",
        name: "红烧肉",
        category: "硬菜大菜",
        time: 50,
        ingredients: ["五花肉", "冰糖", "生抽", "老抽", "八角", "葱", "姜"],
        photo: generateDishSVG("红烧肉", "#991b1b", "🥩✨"),
        steps: "1. 五花肉切方块，冷水下锅加葱姜焯水，沥干水分。\n2. 锅中放少许油和冰糖，小火炒出琥珀色糖色。\n3. 倒入肉块迅速翻炒上色，加入八角、葱姜、生抽、老抽炒香。\n4. 加入足量开水，小火慢炖40分钟，最后大火收汁即可。"
    },
    {
        id: "demo-4",
        name: "家常酸辣汤",
        category: "汤羹",
        time: 20,
        ingredients: ["豆腐", "木耳", "鸡蛋", "香菇", "醋", "白胡椒粉", "葱"],
        photo: generateDishSVG("家常酸辣汤", "#d97706", "🍲🌶️"),
        steps: "1. 豆腐、木耳、香菇切细丝。\n2. 锅中加水烧开，放入豆腐丝、木耳丝和香菇丝煮沸。\n3. 加入生抽、大量白胡椒粉和陈醋调味。\n4. 勾薄芡，淋入打散的鸡蛋花，撒上葱花即可。"
    },
    {
        id: "demo-5",
        name: "可乐鸡翅",
        category: "家常菜",
        time: 25,
        ingredients: ["鸡翅", "可乐", "生抽", "姜", "蒜", "料酒"],
        photo: generateDishSVG("可乐鸡翅", "#7c2d12", "🍗🥤"),
        steps: "1. 鸡翅两面划刀，加料酒和姜片腌制10分钟。\n2. 锅中放少许油，将鸡翅两面煎至金黄。\n3. 加入姜蒜爆香，倒入生抽调味，随后倒入一罐可乐没过鸡翅。\n4. 大火烧开转中火焖15分钟，最后大火收汁至黏稠即可。"
    }
];

// App State
const state = {
    recipes: [],
    myIngredients: [],
    recipeIngredientsForm: [],
    editingRecipeId: null,
    currentPhotoBase64: null,
    matchFilter: "all"
};

// Database Storage Service (IndexedDB with LocalStorage fallback)
const DB_NAME = "RecipeTrackerDB";
const STORE_NAME = "recipes";

class StorageService {
    static db = null;

    static async initDB() {
        return new Promise((resolve) => {
            if (!window.indexedDB) {
                console.warn("IndexedDB not supported, falling back to localStorage.");
                resolve(false);
                return;
            }
            const request = indexedDB.open(DB_NAME, 1);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME, { keyPath: "id" });
                }
            };
            request.onsuccess = (e) => {
                StorageService.db = e.target.result;
                resolve(true);
            };
            request.onerror = () => resolve(false);
        });
    }

    static async getRecipes() {
        if (StorageService.db) {
            return new Promise((resolve) => {
                try {
                    const tx = StorageService.db.transaction(STORE_NAME, "readonly");
                    const store = tx.objectStore(STORE_NAME);
                    const request = store.getAll();
                    request.onsuccess = () => resolve(request.result || []);
                    request.onerror = () => resolve(StorageService.getLocalStorageRecipes());
                } catch (e) {
                    resolve(StorageService.getLocalStorageRecipes());
                }
            });
        }
        return StorageService.getLocalStorageRecipes();
    }

    static async saveRecipes(recipes) {
        if (StorageService.db) {
            return new Promise((resolve) => {
                try {
                    const tx = StorageService.db.transaction(STORE_NAME, "readwrite");
                    const store = tx.objectStore(STORE_NAME);
                    store.clear();
                    recipes.forEach(r => store.put(r));
                    tx.oncomplete = () => {
                        StorageService.saveLocalStorageRecipes(recipes);
                        resolve(true);
                    };
                    tx.onerror = () => {
                        StorageService.saveLocalStorageRecipes(recipes);
                        resolve(false);
                    };
                } catch (e) {
                    StorageService.saveLocalStorageRecipes(recipes);
                    resolve(false);
                }
            });
        }
        StorageService.saveLocalStorageRecipes(recipes);
        return true;
    }

    static getLocalStorageRecipes() {
        try {
            const raw = localStorage.getItem("recipes_data");
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            return [];
        }
    }

    static saveLocalStorageRecipes(recipes) {
        try {
            localStorage.setItem("recipes_data", JSON.stringify(recipes));
        } catch (e) {
            console.error("Failed to save to localStorage:", e);
        }
    }
}
// Image Compression Helper (Canvas)
function compressImage(file, maxWidth = 800, maxHeight = 800, quality = 0.8) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                let width = img.width;
                let height = img.height;

                if (width > maxWidth || height > maxHeight) {
                    if (width / height > maxWidth / maxHeight) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    } else {
                        width = Math.round((width * maxHeight) / height);
                        height = maxHeight;
                    }
                }

                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, width, height);

                const dataUrl = canvas.toDataURL("image/jpeg", quality);
                resolve(dataUrl);
            };
            img.onerror = (err) => reject(err);
        };
        reader.onerror = (err) => reject(err);
    });
}

// Helper Toast Notification
function showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    let iconClass = "fa-circle-info";
    if (type === "success") iconClass = "fa-circle-check";
    if (type === "error") iconClass = "fa-circle-xmark";
    if (type === "warning") iconClass = "fa-triangle-exclamation";
    
    toast.innerHTML = `<i class="fa-solid ${iconClass}"></i> <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Ingredient Match Logic
function ingredientMatches(recipeIng, userIng) {
    const r = recipeIng.trim().toLowerCase();
    const u = userIng.trim().toLowerCase();
    if (!r || !u) return false;
    return r === u || r.includes(u) || u.includes(r);
}

function computeMatch(recipe, userIngredients) {
    if (!userIngredients || userIngredients.length === 0) {
        return { matched: [], missing: recipe.ingredients, ratio: 0, isFull: false, isPartial: false };
    }

    const matched = [];
    const missing = [];

    recipe.ingredients.forEach(ing => {
        const found = userIngredients.some(uIng => ingredientMatches(ing, uIng));
        if (found) {
            matched.push(ing);
        } else {
            missing.push(ing);
        }
    });

    const ratio = recipe.ingredients.length > 0 ? matched.length / recipe.ingredients.length : 0;
    const isFull = missing.length === 0;
    const isPartial = !isFull && matched.length > 0;

    return { matched, missing, ratio, isFull, isPartial };
}

// UI Controllers
function switchTab(tabId) {
    document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.tab === tabId);
    });
    document.querySelectorAll(".tab-pane").forEach(pane => {
        pane.classList.toggle("active", pane.id === `tab-${tabId}`);
    });
    if (tabId === "match") renderMatchView();
    if (tabId === "recipes") renderRecipesView();
}

function updateBadge() {
    const badge = document.getElementById("recipe-count-badge");
    if (badge) badge.textContent = state.recipes.length;
}

// Render Quick Ingredients Pool
function renderQuickIngredientsPool() {
    const poolContainer = document.getElementById("quick-ingredients-pool");
    if (!poolContainer) return;

    // Aggregate unique ingredients
    const set = new Set();
    state.recipes.forEach(r => {
        if (r.ingredients) {
            r.ingredients.forEach(i => set.add(i.trim()));
        }
    });

    const uniqueArr = Array.from(set).sort();
    if (uniqueArr.length === 0) {
        poolContainer.innerHTML = `<span class="empty-hint">尚无菜谱原料数据</span>`;
        return;
    }

    poolContainer.innerHTML = uniqueArr.map(ing => {
        const isSelected = state.myIngredients.includes(ing);
        return `<button type="button" class="quick-tag-btn ${isSelected ? 'active' : ''}" data-ing="${ing}">
            ${isSelected ? '✓ ' : '+ '}${ing}
        </button>`;
    }).join("");
}

// Render My Ingredients Tags
function renderMyIngredientsList() {
    const listEl = document.getElementById("selected-ingredients-list");
    const clearBtn = document.getElementById("clear-ingredients-btn");
    
    if (state.myIngredients.length === 0) {
        listEl.innerHTML = `<span class="empty-hint">暂未添加食材，可在下方快速勾选或直接输入</span>`;
        if (clearBtn) clearBtn.style.display = "none";
    } else {
        listEl.innerHTML = state.myIngredients.map(ing => `
            <span class="tag-chip">
                ${ing}
                <span class="remove-tag" data-ing="${ing}" title="移除">&times;</span>
            </span>
        `).join("");
        if (clearBtn) clearBtn.style.display = "inline-flex";
    }
    renderQuickIngredientsPool();
    renderMatchView();
}

// Render Match Results
function renderMatchView() {
    const gridContainer = document.getElementById("match-results-grid");
    if (!gridContainer) return;

    if (state.recipes.length === 0) {
        gridContainer.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-folder-open"></i>
                <p>暂无菜谱数据，请先点击右上角“录入菜谱”或“数据管理”载入示范数据</p>
            </div>`;
        return;
    }

    if (state.myIngredients.length === 0) {
        gridContainer.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-basket-shopping"></i>
                <p>请在上方输入或点击挑选您现有的食材，小厨将为您匹配能做的菜品</p>
            </div>`;
        return;
    }

    const evaluated = state.recipes.map(r => {
        const info = computeMatch(r, state.myIngredients);
        return { recipe: r, ...info };
    });

    let filtered = evaluated;
    if (state.matchFilter === "full") {
        filtered = evaluated.filter(item => item.isFull);
    } else if (state.matchFilter === "partial") {
        filtered = evaluated.filter(item => item.isPartial);
    } else {
        filtered = evaluated.filter(item => item.matched.length > 0);
    }

    filtered.sort((a, b) => {
        if (a.isFull && !b.isFull) return -1;
        if (!a.isFull && b.isFull) return 1;
        return b.ratio - a.ratio;
    });

    if (filtered.length === 0) {
        gridContainer.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-utensils"></i>
                <p>未找到符合条件的菜品，试着多添加几种常见食材吧！</p>
            </div>`;
        return;
    }

    gridContainer.innerHTML = filtered.map(item => {
        const r = item.recipe;
        const badgeClass = item.isFull ? "full" : "partial";
        const badgeText = item.isFull ? "✓ 完美匹配" : `还缺 ${item.missing.length} 样`;

        const ingredientsHtml = (r.ingredients || []).map(ing => {
            const isMatched = item.matched.includes(ing);
            return `<span class="mini-tag ${isMatched ? 'matched' : 'missing'}">${ing}</span>`;
        }).join("");

        return `
        <div class="recipe-card" data-id="${r.id}">
            <div class="card-img-wrapper">
                <img src="${r.photo || generateDishSVG(r.name, '#94a3b8', '🍲')}" alt="${r.name}" loading="lazy">
                <span class="card-category-badge">${r.category || '家常菜'}</span>
                <span class="card-match-badge ${badgeClass}">${badgeText}</span>
            </div>
            <div class="card-body">
                <h4 class="card-title">${r.name}</h4>
                <div class="card-ingredients">
                    <div class="card-ingredients-title">原料成分:</div>
                    <div class="card-tags">${ingredientsHtml}</div>
                </div>
                <div class="card-footer">
                    <span class="cooking-time"><i class="fa-regular fa-clock"></i> ${r.time ? r.time + '分钟' : '未知'}</span>
                    <div class="card-actions">
                        <button class="action-icon-btn view-btn" title="查看详情" data-id="${r.id}">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        <button class="action-icon-btn edit-btn" title="编辑" data-id="${r.id}">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
    }).join("");
}
// Render All Recipes View
function renderRecipesView() {
    const gridContainer = document.getElementById("recipe-list-grid");
    if (!gridContainer) return;

    const query = (document.getElementById("recipe-search-input").value || "").trim().toLowerCase();
    const category = document.getElementById("category-filter-select").value;

    let list = state.recipes.filter(r => {
        const matchesQuery = !query || r.name.toLowerCase().includes(query) || r.ingredients.some(i => i.toLowerCase().includes(query));
        const matchesCategory = !category || r.category === category;
        return matchesQuery && matchesCategory;
    });

    if (list.length === 0) {
        gridContainer.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-book-open"></i>
                <p>未找到匹配的菜谱记录</p>
            </div>`;
        return;
    }

    gridContainer.innerHTML = list.map(r => {
        const tagsHtml = r.ingredients.map(ing => `<span class="mini-tag">${ing}</span>`).join("");
        return `
        <div class="recipe-card" data-id="${r.id}">
            <div class="card-img-wrapper">
                <img src="${r.photo || generateDishSVG(r.name, '#94a3b8', '🍲')}" alt="${r.name}" loading="lazy">
                <span class="card-category-badge">${r.category || '家常菜'}</span>
            </div>
            <div class="card-body">
                <h4 class="card-title">${r.name}</h4>
                <div class="card-ingredients">
                    <div class="card-ingredients-title">用到的原料:</div>
                    <div class="card-tags">${tagsHtml}</div>
                </div>
                <div class="card-footer">
                    <span class="cooking-time"><i class="fa-regular fa-clock"></i> ${r.time ? r.time + '分钟' : '快手烹饪'}</span>
                    <div class="card-actions">
                        <button class="action-icon-btn view-btn" title="查看详情" data-id="${r.id}">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        <button class="action-icon-btn edit-btn" title="编辑" data-id="${r.id}">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button class="action-icon-btn delete delete-btn" title="删除" data-id="${r.id}">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
    }).join("");
}

// Recipe Form Tag Builder
function renderRecipeIngredientsTags() {
    const container = document.getElementById("recipe-ingredients-tags");
    if (!container) return;

    if (state.recipeIngredientsForm.length === 0) {
        container.innerHTML = `<span class="empty-hint">暂未添加原料</span>`;
        return;
    }

    container.innerHTML = state.recipeIngredientsForm.map((ing, idx) => `
        <span class="tag-chip">
            ${ing}
            <span class="remove-recipe-ing" data-index="${idx}" title="删除">&times;</span>
        </span>
    `).join("");
}

// Open Recipe Modal
function openRecipeModal(recipeId) {
    const recipe = state.recipes.find(r => r.id === recipeId);
    if (!recipe) return;

    const modal = document.getElementById("recipe-modal");
    const modalBody = document.getElementById("modal-body");

    const matchInfo = state.myIngredients.length > 0 ? computeMatch(recipe, state.myIngredients) : null;
    let matchBadgeHtml = "";
    if (matchInfo) {
        if (matchInfo.isFull) {
            matchBadgeHtml = `<span class="tag-chip" style="background:#dcfce7;color:#15803d;border-color:#86efac;">✓ 现有食材可直接烹饪</span>`;
        } else if (matchInfo.isPartial) {
            matchBadgeHtml = `<span class="tag-chip" style="background:#fef3c7;color:#b45309;border-color:#fde68a;">还缺食材: ${matchInfo.missing.join(', ')}</span>`;
        }
    }

    const ingredientsBadges = recipe.ingredients.map(ing => {
        const isMatched = matchInfo && matchInfo.matched.includes(ing);
        return `<span class="tag-chip" style="${isMatched ? 'background:#dcfce7;color:#15803d;' : ''}">${ing}</span>`;
    }).join(" ");

    modalBody.innerHTML = `
        <img class="modal-hero-img" src="${recipe.photo || generateDishSVG(recipe.name, '#94a3b8', '🍲')}" alt="${recipe.name}">
        <div class="modal-details">
            <h2>${recipe.name}</h2>
            <div class="modal-meta">
                <span class="badge" style="background:#f1f5f9;color:#334155;">分类: ${recipe.category || '家常菜'}</span>
                <span class="badge" style="background:#f1f5f9;color:#334155;"><i class="fa-regular fa-clock"></i> ${recipe.time ? recipe.time + ' 分钟' : '未知'}</span>
                ${matchBadgeHtml}
            </div>

            <div class="modal-section">
                <h4><i class="fa-solid fa-basket-shopping"></i> 所需原料</h4>
                <div class="tags-list">${ingredientsBadges}</div>
            </div>

            <div class="modal-section">
                <h4><i class="fa-solid fa-fire"></i> 烹饪步骤与心得</h4>
                <div class="steps-content">${recipe.steps || '暂无详细步骤说明。'}</div>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:20px;">
                <button class="btn btn-secondary modal-edit-btn" data-id="${recipe.id}">
                    <i class="fa-solid fa-pen"></i> 编辑菜谱
                </button>
            </div>
        </div>
    `;

    modal.classList.add("active");
}

function closeRecipeModal() {
    const modal = document.getElementById("recipe-modal");
    if (modal) modal.classList.remove("active");
}

// Edit Recipe Populator
function populateFormForEdit(recipeId) {
    const recipe = state.recipes.find(r => r.id === recipeId);
    if (!recipe) return;

    state.editingRecipeId = recipe.id;
    document.getElementById("recipe-id").value = recipe.id;
    document.getElementById("recipe-name").value = recipe.name;
    document.getElementById("recipe-category").value = recipe.category || "家常菜";
    document.getElementById("recipe-time").value = recipe.time || "";
    document.getElementById("recipe-steps").value = recipe.steps || "";
    
    state.recipeIngredientsForm = [...(recipe.ingredients || [])];
    renderRecipeIngredientsTags();

    state.currentPhotoBase64 = recipe.photo || null;
    const previewImg = document.getElementById("photo-preview");
    const previewContainer = document.getElementById("preview-container");
    const placeholder = document.getElementById("upload-placeholder");

    if (state.currentPhotoBase64) {
        previewImg.src = state.currentPhotoBase64;
        previewContainer.style.display = "block";
        placeholder.style.display = "none";
    } else {
        previewContainer.style.display = "none";
        placeholder.style.display = "block";
    }

    document.getElementById("form-title").innerHTML = `<i class="fa-solid fa-pen-to-square"></i> 修改菜谱: ${recipe.name}`;
    document.getElementById("submit-recipe-btn").innerHTML = `<i class="fa-solid fa-check"></i> 保存修改`;
    document.getElementById("cancel-edit-btn").style.display = "inline-flex";

    closeRecipeModal();
    switchTab("add");
}

function resetRecipeForm() {
    state.editingRecipeId = null;
    state.currentPhotoBase64 = null;
    state.recipeIngredientsForm = [];

    document.getElementById("recipe-form").reset();
    document.getElementById("recipe-id").value = "";
    document.getElementById("preview-container").style.display = "none";
    document.getElementById("upload-placeholder").style.display = "block";
    
    document.getElementById("form-title").innerHTML = `<i class="fa-solid fa-utensils"></i> 录入新菜谱`;
    document.getElementById("submit-recipe-btn").innerHTML = `<i class="fa-solid fa-floppy-disk"></i> 保存菜谱`;
    document.getElementById("cancel-edit-btn").style.display = "none";

    renderRecipeIngredientsTags();
}

// Save Recipe Handler
async function handleSaveRecipe(e) {
    e.preventDefault();
    const name = document.getElementById("recipe-name").value.trim();
    if (!name) {
        showToast("请输入菜品名称", "warning");
        return;
    }

    if (state.recipeIngredientsForm.length === 0) {
        showToast("请至少添加一种原料/食材", "warning");
        return;
    }

    const category = document.getElementById("recipe-category").value;
    const timeVal = document.getElementById("recipe-time").value;
    const time = timeVal ? parseInt(timeVal) : null;
    const steps = document.getElementById("recipe-steps").value.trim();

    const recipeData = {
        id: state.editingRecipeId || "recipe-" + Date.now(),
        name,
        category,
        time,
        ingredients: [...state.recipeIngredientsForm],
        photo: state.currentPhotoBase64 || generateDishSVG(name, '#94a3b8', '🍲'),
        steps
    };

    if (state.editingRecipeId) {
        const index = state.recipes.findIndex(r => r.id === state.editingRecipeId);
        if (index !== -1) state.recipes[index] = recipeData;
        showToast("菜谱修改成功！", "success");
    } else {
        state.recipes.unshift(recipeData);
        showToast("新菜谱添加成功！", "success");
    }

    await StorageService.saveRecipes(state.recipes);
    updateBadge();
    resetRecipeForm();
    switchTab("recipes");
}

// Delete Recipe
async function deleteRecipe(recipeId) {
    if (!confirm("确定要删除这道菜谱吗？此操作无法撤销。")) return;

    state.recipes = state.recipes.filter(r => r.id !== recipeId);
    await StorageService.saveRecipes(state.recipes);
    updateBadge();
    renderRecipesView();
    renderMatchView();
    renderQuickIngredientsPool();
    showToast("菜谱已删除", "success");
}

// Import & Export Data
function exportData() {
    if (state.recipes.length === 0) {
        showToast("暂无可导出的菜谱数据", "warning");
        return;
    }
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.recipes, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `recipe_backup_${new Date().toISOString().slice(0,10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast("菜谱数据已导出 JSON！", "success");
}

function importData(file) {
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const imported = JSON.parse(e.target.result);
            if (Array.isArray(imported)) {
                state.recipes = imported;
                await StorageService.saveRecipes(state.recipes);
                updateBadge();
                renderRecipesView();
                renderQuickIngredientsPool();
                showToast(`成功导入 ${imported.length} 道菜谱！`, "success");
            } else {
                showToast("JSON文件格式不正确", "error");
            }
        } catch (err) {
            showToast("解析JSON数据出错", "error");
        }
    };
    reader.readAsText(file);
}
// Event Listeners Setup
function setupEventListeners() {
    // Navigation Tabs
    document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    // My Ingredients Input & Quick Select
    const myIngInput = document.getElementById("my-ingredients-input");
    const addMyIngBtn = document.getElementById("add-my-ingredient-btn");
    
    function addMyIngredientsFromInput() {
        const val = myIngInput.value;
        if (!val) return;
        const items = val.split(/[,，\s]+/).map(s => s.trim()).filter(Boolean);
        items.forEach(item => {
            if (!state.myIngredients.includes(item)) {
                state.myIngredients.push(item);
            }
        });
        myIngInput.value = "";
        renderMyIngredientsList();
    }

    if (addMyIngBtn) addMyIngBtn.addEventListener("click", addMyIngredientsFromInput);
    if (myIngInput) {
        myIngInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                addMyIngredientsFromInput();
            }
        });
    }

    // Remove My Ingredient Tag
    const selectedList = document.getElementById("selected-ingredients-list");
    if (selectedList) {
        selectedList.addEventListener("click", (e) => {
            if (e.target.classList.contains("remove-tag")) {
                const ing = e.target.dataset.ing;
                state.myIngredients = state.myIngredients.filter(i => i !== ing);
                renderMyIngredientsList();
            }
        });
    }

    // Clear My Ingredients
    const clearIngBtn = document.getElementById("clear-ingredients-btn");
    if (clearIngBtn) {
        clearIngBtn.addEventListener("click", () => {
            state.myIngredients = [];
            renderMyIngredientsList();
        });
    }

    // Quick Ingredients Pool Click
    const quickPool = document.getElementById("quick-ingredients-pool");
    if (quickPool) {
        quickPool.addEventListener("click", (e) => {
            const btn = e.target.closest(".quick-tag-btn");
            if (btn) {
                const ing = btn.dataset.ing;
                if (state.myIngredients.includes(ing)) {
                    state.myIngredients = state.myIngredients.filter(i => i !== ing);
                } else {
                    state.myIngredients.push(ing);
                }
                renderMyIngredientsList();
            }
        });
    }

    // Match Filter Radios
    document.querySelectorAll("input[name='match-filter']").forEach(radio => {
        radio.addEventListener("change", (e) => {
            state.matchFilter = e.target.value;
            renderMatchView();
        });
    });

    // Recipe Search & Category Filter
    const searchInput = document.getElementById("recipe-search-input");
    const categorySelect = document.getElementById("category-filter-select");
    if (searchInput) searchInput.addEventListener("input", renderRecipesView);
    if (categorySelect) categorySelect.addEventListener("change", renderRecipesView);

    // Recipe Form Ingredients Input
    const recipeIngInput = document.getElementById("recipe-ingredient-input");
    const addRecipeIngBtn = document.getElementById("add-recipe-ingredient-btn");

    function addRecipeIngredient() {
        const val = recipeIngInput.value.trim();
        if (val && !state.recipeIngredientsForm.includes(val)) {
            state.recipeIngredientsForm.push(val);
            recipeIngInput.value = "";
            renderRecipeIngredientsTags();
        }
    }

    if (addRecipeIngBtn) addRecipeIngBtn.addEventListener("click", addRecipeIngredient);
    if (recipeIngInput) {
        recipeIngInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                addRecipeIngredient();
            }
        });
    }

    const tagsContainer = document.getElementById("recipe-ingredients-tags");
    if (tagsContainer) {
        tagsContainer.addEventListener("click", (e) => {
            if (e.target.classList.contains("remove-recipe-ing")) {
                const idx = parseInt(e.target.dataset.index);
                state.recipeIngredientsForm.splice(idx, 1);
                renderRecipeIngredientsTags();
            }
        });
    }
    // Image Upload & Compression
    const uploadArea = document.getElementById("image-upload-area");
    const photoInput = document.getElementById("recipe-photo-input");
    const removePhotoBtn = document.getElementById("remove-photo-btn");

    if (uploadArea && photoInput) {
        uploadArea.addEventListener("click", (e) => {
            if (e.target.closest("#remove-photo-btn")) return;
            photoInput.click();
        });

        uploadArea.addEventListener("dragover", (e) => {
            e.preventDefault();
            uploadArea.classList.add("dragover");
        });
        uploadArea.addEventListener("dragleave", () => uploadArea.classList.remove("dragover"));
        uploadArea.addEventListener("drop", async (e) => {
            e.preventDefault();
            uploadArea.classList.remove("dragover");
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                await handleImageFile(e.dataTransfer.files[0]);
            }
        });
    }

    if (photoInput) {
        photoInput.addEventListener("change", async (e) => {
            if (e.target.files && e.target.files[0]) {
                await handleImageFile(e.target.files[0]);
            }
        });
    }

    async function handleImageFile(file) {
        try {
            const compressed = await compressImage(file);
            state.currentPhotoBase64 = compressed;
            const previewEl = document.getElementById("photo-preview");
            const previewCont = document.getElementById("preview-container");
            const placeholderEl = document.getElementById("upload-placeholder");
            if (previewEl) previewEl.src = compressed;
            if (previewCont) previewCont.style.display = "block";
            if (placeholderEl) placeholderEl.style.display = "none";
            showToast("图片已自动优化上传", "success");
        } catch (err) {
            showToast("图片读取失败", "error");
        }
    }

    if (removePhotoBtn) {
        removePhotoBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            state.currentPhotoBase64 = null;
            const previewEl = document.getElementById("photo-preview");
            const previewCont = document.getElementById("preview-container");
            const placeholderEl = document.getElementById("upload-placeholder");
            if (previewEl) previewEl.src = "";
            if (previewCont) previewCont.style.display = "none";
            if (placeholderEl) placeholderEl.style.display = "block";
            if (photoInput) photoInput.value = "";
        });
    }

    // Recipe Form Submit & Cancel
    const recipeForm = document.getElementById("recipe-form");
    if (recipeForm) recipeForm.addEventListener("submit", handleSaveRecipe);

    const cancelEditBtn = document.getElementById("cancel-edit-btn");
    if (cancelEditBtn) cancelEditBtn.addEventListener("click", resetRecipeForm);

    // Global Delegated Click Handler for Cards & Modals
    document.addEventListener("click", (e) => {
        const viewBtn = e.target.closest(".view-btn");
        if (viewBtn) {
            openRecipeModal(viewBtn.dataset.id);
            return;
        }

        const editBtn = e.target.closest(".edit-btn");
        if (editBtn) {
            populateFormForEdit(editBtn.dataset.id);
            return;
        }

        const deleteBtn = e.target.closest(".delete-btn");
        if (deleteBtn) {
            deleteRecipe(deleteBtn.dataset.id);
            return;
        }

        const modalEditBtn = e.target.closest(".modal-edit-btn");
        if (modalEditBtn) {
            populateFormForEdit(modalEditBtn.dataset.id);
            return;
        }
    });

    // Modal Close
    const modalCloseBtn = document.getElementById("modal-close-btn");
    if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeRecipeModal);

    const recipeModal = document.getElementById("recipe-modal");
    if (recipeModal) {
        recipeModal.addEventListener("click", (e) => {
            if (e.target.id === "recipe-modal") closeRecipeModal();
        });
    }

    // Settings Actions
    const exportBtn = document.getElementById("export-data-btn");
    if (exportBtn) exportBtn.addEventListener("click", exportData);
    
    const importInput = document.getElementById("import-file-input");
    const importBtn = document.getElementById("import-data-btn");
    if (importBtn && importInput) {
        importBtn.addEventListener("click", () => importInput.click());
        importInput.addEventListener("change", (e) => {
            if (e.target.files && e.target.files[0]) {
                importData(e.target.files[0]);
            }
        });
    }

    const resetDemoBtn = document.getElementById("reset-demo-btn");
    if (resetDemoBtn) {
        resetDemoBtn.addEventListener("click", async () => {
            if (confirm("这将会用标准示范菜谱替换当前的数据，是否继续？")) {
                state.recipes = [...DEMO_RECIPES];
                await StorageService.saveRecipes(state.recipes);
                updateBadge();
                renderRecipesView();
                renderQuickIngredientsPool();
                renderMatchView();
                showToast("示范菜谱已成功恢复！", "success");
            }
        });
    }

    const clearAllBtn = document.getElementById("clear-all-btn");
    if (clearAllBtn) {
        clearAllBtn.addEventListener("click", async () => {
            if (confirm("确定要清空所有菜谱数据吗？本操作不可撤销！")) {
                state.recipes = [];
                await StorageService.saveRecipes(state.recipes);
                updateBadge();
                renderRecipesView();
                renderQuickIngredientsPool();
                renderMatchView();
                showToast("已清空所有本地菜谱数据", "warning");
            }
        });
    }
}

// App Initialization
async function initApp() {
    await StorageService.initDB();
    state.recipes = await StorageService.getRecipes();

    if (state.recipes.length === 0) {
        state.recipes = [...DEMO_RECIPES];
        await StorageService.saveRecipes(state.recipes);
    }

    setupEventListeners();
    updateBadge();
    renderQuickIngredientsPool();
    renderMatchView();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
} else {
    initApp();
}
