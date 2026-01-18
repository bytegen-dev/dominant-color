const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const previewSection = document.getElementById('previewSection');
const previewImage = document.getElementById('previewImage');
const removeBtn = document.getElementById('removeBtn');
const extractBtn = document.getElementById('extractBtn');
const loading = document.getElementById('loading');
const resultsSection = document.getElementById('resultsSection');
const colorsGrid = document.getElementById('colorsGrid');

let selectedFile = null;

uploadArea.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
});

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    
    const file = e.dataTransfer.files[0];
    if (file) {
        handleFile(file);
    }
});

document.addEventListener('paste', async (e) => {
    e.preventDefault();
    
    const items = e.clipboardData.items;
    
    for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
            const blob = items[i].getAsFile();
            
            const file = new File([blob], `pasted-image-${Date.now()}.png`, {
                type: blob.type || 'image/png'
            });
            
            handleFile(file);
            return;
        }
    }
});

function handleFile(file) {
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
        alert('Invalid file type. Please upload a PNG, JPG, or JPEG image.');
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert('File too large. Maximum size is 5MB.');
        return;
    }

    selectedFile = file;

    const reader = new FileReader();
    reader.onload = (e) => {
        previewImage.src = e.target.result;
        previewSection.style.display = 'block';
        extractBtn.style.display = 'block';
        uploadArea.style.display = 'none';
        resultsSection.style.display = 'none';
    };
    reader.readAsDataURL(file);
}

removeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    resetUpload();
});

function resetUpload() {
    selectedFile = null;
    fileInput.value = '';
    previewSection.style.display = 'none';
    extractBtn.style.display = 'none';
    uploadArea.style.display = 'block';
    resultsSection.style.display = 'none';
    colorsGrid.innerHTML = '';
}

extractBtn.addEventListener('click', async () => {
    if (!selectedFile) return;

    loading.style.display = 'block';
    extractBtn.disabled = true;
    resultsSection.style.display = 'none';

    try {
        const formData = new FormData();
        formData.append('image', selectedFile);

        const response = await fetch('/api/extract', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to extract colors');
        }

        displayResults(data);

    } catch (error) {
        alert(`Error: ${error.message}`);
    } finally {
        loading.style.display = 'none';
        extractBtn.disabled = false;
    }
});

function displayResults(data) {
    colorsGrid.innerHTML = '';

    const colorLabels = ['Primary', 'Secondary', 'Tertiary'];
    const colorKeys = ['primary', 'secondary', 'tertiary'];

    colorKeys.forEach((key, index) => {
        if (data[key]) {
            const colorCard = createColorCard(colorLabels[index], data[key]);
            colorsGrid.appendChild(colorCard);
        }
    });

    resultsSection.style.display = 'block';
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function createColorCard(label, hexColor) {
    const card = document.createElement('div');
    card.className = 'color-card';

    const swatch = document.createElement('div');
    swatch.className = 'color-swatch';
    swatch.style.backgroundColor = hexColor;
    swatch.setAttribute('aria-label', `${label} color: ${hexColor}`);

    const labelEl = document.createElement('div');
    labelEl.className = 'color-label';
    labelEl.textContent = label;

    const hexEl = document.createElement('div');
    hexEl.className = 'color-hex';
    hexEl.textContent = hexColor.toUpperCase();

    const copyBtn = document.createElement('button');
    copyBtn.className = 'copy-btn';
    copyBtn.textContent = 'Copy Hex';
    copyBtn.addEventListener('click', () => copyToClipboard(hexColor, copyBtn));

    swatch.addEventListener('click', () => copyToClipboard(hexColor, copyBtn));

    card.appendChild(swatch);
    card.appendChild(labelEl);
    card.appendChild(hexEl);
    card.appendChild(copyBtn);

    return card;
}

async function copyToClipboard(text, button) {
    try {
        await navigator.clipboard.writeText(text);
        
        const originalText = button.textContent;
        button.textContent = 'Copied!';
        button.classList.add('copied');
        
        setTimeout(() => {
            button.textContent = originalText;
            button.classList.remove('copied');
        }, 2000);
    } catch (err) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        
        try {
            document.execCommand('copy');
            button.textContent = 'Copied!';
            button.classList.add('copied');
            setTimeout(() => {
                button.textContent = 'Copy Hex';
                button.classList.remove('copied');
            }, 2000);
        } catch (err) {
            alert('Failed to copy to clipboard');
        }
        
        document.body.removeChild(textArea);
    }
}
