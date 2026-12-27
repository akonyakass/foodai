document.addEventListener('DOMContentLoaded', () => {
    const dropArea = document.getElementById('drop-area');
    const fileElem = document.getElementById('fileElem');
    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    const imagePreviewImg = document.getElementById('imagePreviewImg');

    const resultsSection = document.getElementById('resultsSection');
    const foodNameSpan = document.getElementById('foodName');

    const descEnSpan = document.getElementById('descEn');
    const descRuSpan = document.getElementById('descRu');
    const descKkSpan = document.getElementById('descKk');
    const ingredientsList = document.getElementById('ingredientsList');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const errorMessagesDiv = document.getElementById('errorMessages');

    const langToggle = document.getElementById("lang-toggle");
    const langMenu = document.getElementById("lang-menu");
    const translations = {
      en: {
        sub_title: "AI-powered Central Asian cuisine recognition",
        highlight: "Discover the world",
        title: "of Central Asian cuisine",
        hero_subtext: "Upload a photo of a dish and let AI identify its name, ingredients, and cultural history from the rich heritage of Central Asia.",
        classes: "⭐ 239 classes",
        upload_title: "Upload food image",
        upload_subtext: "Supports JPG, PNG, WebP files up to 10MB",
        drop_text: "Drag image here",
        drop_subtext: "or choose one of the options below",
        upload_btn: "📤 Choose file",
        loading: "Loading...",
        results: "Results:",
        recognized_dish: "Recognized dish:", 
        description_title: "Description:", 
        ingredients: "Ingredients:",
        button: "🌐 English ▾",
        error_no_file: 'Please select an image to upload.', 
        error_invalid_file_type: 'Please select an image file (JPG, PNG, WebP).',
        error_upload_failed: 'An error occurred while uploading the image.',
        no_description: 'No description.',
        no_ingredients: 'Ingredients not specified.',
        unknown_dish: 'Unknown',
        raw_ml_predictions: 'ML Predictions (for debugging):' 
      },
      ru: {
        sub_title: "Распознавание центральноазиатской кухни с использованием искусственного интеллекта",
        highlight: "Откройте для себя мир",
        title: "центральноазиатской кухни",
        hero_subtext: "Загрузите фото блюда, и искусственный интеллект определит его название, ингредиенты и культурную историю из богатого наследия Центральной Азии.",
        classes: "⭐ 239 классов",
        upload_title: "Загрузить изображение блюда",
        upload_subtext: "Поддерживаются файлы JPG, PNG, WebP размером до 10 МБ",
        drop_text: "Перетащите изображение сюда",
        drop_subtext: "или выберите один из вариантов ниже",
        upload_btn: "📤 Выбрать файл",
        loading: "Загрузка...",
        results: "Результаты:",
        recognized_dish: "Распознанное блюдо:",
        description_title: "Описание:",
        ingredients: "Ингредиенты:",
        button: "🌐 Русский ▾",
        error_no_file: 'Пожалуйста, выберите изображение для загрузки.',
        error_invalid_file_type: 'Пожалуйста, выберите файл изображения (JPG, PNG, WebP).',
        error_upload_failed: 'Произошла ошибка при загрузке изображения.',
        no_description: 'Нет описания.',
        no_ingredients: 'Ингредиенты не указаны.',
        unknown_dish: 'Неизвестно',
        raw_ml_predictions: 'Предсказания ML (для отладки):'
      },
      kk: {
        sub_title: "Жасанды интеллект көмегімен Орталық Азия асханасын тану",
        highlight: "Орталық Азия асханасының",
        title: "әлемін ашыңыз",
        hero_subtext: "Тағамның суретін жүктеңіз — жасанды интеллект Орталық Азияның бай мұрасынан оның атауын, құрамын және мәдени тарихын анықтап береді.",
        classes: "⭐ 239 класстар",
        upload_title: "Тағам суретін жүктеу",
        upload_subtext: "JPG, PNG, WebP файлдарын 10 МБ-қа дейін қолдайды",
        drop_text: "Суретті мұнда тастаңыз",
        drop_subtext: "немесе төмендегі опциялардың бірін таңдаңыз",
        upload_btn: "📤 Файлды таңдау",
        loading: "Жүктелуде...",
        results: "Нәтижелер:",
        recognized_dish: "Танылған тағам:",
        description_title: "Сипаттама:",
        ingredients: "Құрамы:",
        button: "🌐 Қазақша ▾",
        error_no_file: 'Жүктеу үшін суретті таңдаңыз.',
        error_invalid_file_type: 'Сурет файлын таңдаңыз (JPG, PNG, WebP).',
        error_upload_failed: 'Суретті жүктеу кезінде қате орын алды.',
        no_description: 'Сипаттама жоқ.',
        no_ingredients: 'Ингредиенттер көрсетілмеген.',
        unknown_dish: 'Белгісіз',
        raw_ml_predictions: 'ML болжамдары (жөндеу үшін):'
      }
    };

    let currentLanguage = localStorage.getItem('language') || 'en';

    // Функция для применения переводов
    function applyTranslations(lang) {
        const t = translations[lang];
        if (!t) {
            console.warn(`Translations for language '${lang}' not found.`);
            return;
        }

        document.querySelectorAll("[data-i18n]").forEach(el => {
            const key = el.getAttribute("data-i18n");
            if (key === 'highlight' || key === 'title') {
                el.textContent = t[key];
            } else if (key === 'classes') {

                el.textContent = '⭐ ' + t[key].split('⭐ ')[1];
            }
            else {
                if (t[key]) el.textContent = t[key];
            }
        });
        langToggle.textContent = t.button;
        loadingIndicator.textContent = t.loading;
    }

    // Функция для очистки результатов
    function clearResults() {
        resultsSection.style.display = 'none';
        imagePreviewImg.style.display = 'none'; // Скрываем превью при очистке
        imagePreviewImg.src = '#'; // Сбрасываем src превью
        foodNameSpan.textContent = '';
        descEnSpan.textContent = '';
        descRuSpan.textContent = '';
        descKkSpan.textContent = '';
        ingredientsList.innerHTML = '';
        // mlPredictionsPre.textContent = ''; // Убрано, т.к. секция удалена
        hideErrorMessage();
    }

    // Показать индикатор загрузки
    function showLoading() {
        loadingIndicator.style.display = 'block';
        fileElem.disabled = true;
        dropArea.style.pointerEvents = 'none';
    }

    // Скрыть индикатор загрузки
    function hideLoading() {
        loadingIndicator.style.display = 'none';
        fileElem.disabled = false;
        dropArea.style.pointerEvents = 'auto';
    }

    // Показать сообщение об ошибке (с учетом текущего языка)
    function showErrorMessage(messageKey) {
        const t = translations[currentLanguage];
        // Если messageKey уже является полной строкой ошибки (например, от fetch), используем ее.
        // Иначе, пытаемся найти перевод.
        const errorMessage = t[messageKey] || messageKey;
        errorMessagesDiv.textContent = errorMessage;
        errorMessagesDiv.style.display = 'block';
    }

    // Скрыть сообщение об ошибке
    function hideErrorMessage() {
        errorMessagesDiv.style.display = 'none';
        errorMessagesDiv.textContent = '';
    }

    async function handleFiles(files) {
        const file = files[0];
        if (!file) {
            hideLoading();
            showErrorMessage('error_no_file');
            return;
        }

        if (!file.type.startsWith('image/')) {
            hideLoading();
            showErrorMessage('error_invalid_file_type');
            return;
        }

        clearResults();
        showLoading();
        hideErrorMessage();

        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreviewImg.src = e.target.result;
            imagePreviewImg.style.display = 'block';
        };
        reader.readAsDataURL(file);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('lang', currentLanguage);

        try {
            const response = await fetch('/api/upload-image/', {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || translations[currentLanguage].error_upload_failed);
            }

            const data = await response.json();
            console.log('API Response:', data);

            foodNameSpan.textContent = data.food_name || translations[currentLanguage].unknown_dish;
            descEnSpan.textContent = data.description.en || translations['en'].no_description;
            descRuSpan.textContent = data.description.ru || translations['ru'].no_description;
            descKkSpan.textContent = data.description.kk || translations['kk'].no_description;

            ingredientsList.innerHTML = '';
            if (data.ingredients && data.ingredients.length > 0) {
                data.ingredients.forEach(item => {
                    const li = document.createElement('li');
                    li.textContent = item;
                    ingredientsList.appendChild(li);
                });
            } else {
                const li = document.createElement('li');
                li.textContent = translations[currentLanguage].no_ingredients;
                ingredientsList.appendChild(li);
            }

            // mlPredictionsPre.textContent = JSON.stringify(data.ml_predictions, null, 2); // Убрано
            resultsSection.style.display = 'block';

        } catch (error) {
            console.error('Ошибка:', error);
            showErrorMessage(`Ошибка: ${error.message}`);
        } finally {
            hideLoading();
        }
    }

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      dropArea.addEventListener(eventName, preventDefaults, false)
    });
    function preventDefaults(e) {
      e.preventDefault();
      e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
      dropArea.addEventListener(eventName, () => dropArea.classList.add('highlight'), false)
    });
    ['dragleave', 'drop'].forEach(eventName => {
      dropArea.addEventListener(eventName, () => dropArea.classList.remove('highlight'), false)
    });

    dropArea.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    }, false);

    fileElem.addEventListener('change', (event) => {
        handleFiles(event.target.files);
    });

    if (langToggle && langMenu) {
        const initialLangItem = langMenu.querySelector(`[data-lang="${currentLanguage}"]`);
        if (initialLangItem) {
            langToggle.innerHTML = `🌐 ${initialLangItem.textContent} ▾`;
        } else {

            langToggle.innerHTML = `🌐 English ▾`;
            currentLanguage = 'en';
            localStorage.setItem('language', 'en');
        }
        applyTranslations(currentLanguage);

        langToggle.addEventListener("click", (e) => {
            e.stopPropagation(); 
            langMenu.classList.toggle("active"); 
        });

        document.addEventListener("click", (e) => {
            if (!e.target.closest(".language-dropdown")) {
                langMenu.classList.remove("active");
            }
        });

        langMenu.querySelectorAll("li").forEach(item => {
            item.addEventListener("click", () => {
                const selectedLang = item.getAttribute("data-lang");
                if (selectedLang !== currentLanguage) {
                    currentLanguage = selectedLang;
                    localStorage.setItem('language', currentLanguage);
                    langToggle.innerHTML = `🌐 ${item.textContent} ▾`;
                    langMenu.classList.remove("active");
                    applyTranslations(currentLanguage); 
                }
            });
        });
    }
});