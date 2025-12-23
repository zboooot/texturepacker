/**
 * Texture Packer - 主应用程序（简化版）
 */

class TexturePackerApp {
    constructor() {
        this.packer = null;
        this.loadedImages = [];
        this.canvas = null;
        this.ctx = null;

        this.init();
    }

    init() {
        // 获取DOM元素
        this.canvas = document.getElementById('previewCanvas');
        this.ctx = this.canvas.getContext('2d');

        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.uploadBtn = document.getElementById('uploadBtn');
        this.packBtn = document.getElementById('packBtn');
        this.exportPngBtn = document.getElementById('exportPngBtn');
        this.exportJsonBtn = document.getElementById('exportJsonBtn');
        this.exportAllBtn = document.getElementById('exportAllBtn');

        this.imageList = document.getElementById('imageList');
        this.emptyState = document.getElementById('emptyState');

        this.atlasSizeDisplay = document.getElementById('atlasSize');
        this.imageCountDisplay = document.getElementById('imageCount');
        this.efficiencyDisplay = document.getElementById('efficiency');
        this.listCount = document.getElementById('listCount');

        // 设置输入
        this.gridColumnsInput = document.getElementById('gridColumns');
        this.gridRowsInput = document.getElementById('gridRows');
        this.paddingInput = document.getElementById('padding');

        // 绑定事件
        this.bindEvents();

        // 初始化packer
        this.updatePackerSettings();
    }

    bindEvents() {
        // 上传区域点击
        this.uploadArea.addEventListener('click', () => {
            this.fileInput.click();
        });

        this.uploadBtn.addEventListener('click', () => {
            this.fileInput.click();
        });

        // 文件选择
        this.fileInput.addEventListener('change', (e) => {
            this.handleFiles(e.target.files);
        });

        // 拖拽上传
        this.uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadArea.classList.add('drag-over');
        });

        this.uploadArea.addEventListener('dragleave', () => {
            this.uploadArea.classList.remove('drag-over');
        });

        this.uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadArea.classList.remove('drag-over');
            this.handleFiles(e.dataTransfer.files);
        });

        // 打包按钮
        this.packBtn.addEventListener('click', () => {
            this.packImages();
        });

        // 导出按钮
        this.exportPngBtn.addEventListener('click', () => {
            this.exportPNG();
        });

        this.exportJsonBtn.addEventListener('click', () => {
            this.exportJSON();
        });

        this.exportAllBtn.addEventListener('click', () => {
            this.exportAll();
        });

        // 设置变更
        [this.gridColumnsInput, this.gridRowsInput, this.paddingInput].forEach(input => {
            input.addEventListener('change', () => {
                this.updatePackerSettings();
                if (this.loadedImages.length > 0) {
                    this.packImages();
                }
            });
        });
    }

    /**
     * 更新打包器设置
     */
    updatePackerSettings() {
        this.packer = new TexturePacker({
            gridColumns: parseInt(this.gridColumnsInput.value) || 0,
            gridRows: parseInt(this.gridRowsInput.value) || 0,
            padding: parseInt(this.paddingInput.value)
        });
    }

    /**
     * 处理上传的文件
     */
    async handleFiles(files) {
        const imageFiles = Array.from(files).filter(file =>
            file.type.startsWith('image/')
        );

        if (imageFiles.length === 0) {
            alert('请选择有效的图片文件');
            return;
        }

        // 排序文件（按名称）
        imageFiles.sort((a, b) => a.name.localeCompare(b.name));

        for (let file of imageFiles) {
            await this.loadImage(file);
        }

        this.updateImageList();
        this.packBtn.disabled = false;

        // 自动打包
        this.packImages();
    }

    /**
     * 加载单个图片
     */
    loadImage(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                const img = new Image();

                img.onload = () => {
                    this.loadedImages.push({
                        name: file.name,
                        img: img,
                        file: file
                    });
                    resolve();
                };

                img.onerror = reject;
                img.src = e.target.result;
            };

            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    /**
     * 更新图片列表显示
     */
    updateImageList() {
        this.imageList.innerHTML = '';
        this.listCount.textContent = `(${this.loadedImages.length})`;
        this.imageCountDisplay.textContent = `图片: ${this.loadedImages.length}`;

        this.loadedImages.forEach((imageData, index) => {
            const item = document.createElement('div');
            item.className = 'image-item';

            const img = document.createElement('img');
            img.src = imageData.img.src;
            item.appendChild(img);

            const name = document.createElement('div');
            name.className = 'image-name';
            name.textContent = imageData.name;
            name.title = imageData.name;
            item.appendChild(name);

            const removeBtn = document.createElement('button');
            removeBtn.className = 'remove-btn';
            removeBtn.innerHTML = '×';
            removeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.removeImage(index);
            });
            item.appendChild(removeBtn);

            this.imageList.appendChild(item);
        });
    }

    /**
     * 移除图片
     */
    removeImage(index) {
        this.loadedImages.splice(index, 1);
        this.updateImageList();

        if (this.loadedImages.length === 0) {
            this.packBtn.disabled = true;
            this.clearCanvas();
            this.disableExportButtons();
        } else {
            this.packImages();
        }
    }

    /**
     * 打包图片
     */
    packImages() {
        if (this.loadedImages.length === 0) {
            return;
        }

        // 重置packer
        this.updatePackerSettings();

        // 添加所有图片
        for (let imageData of this.loadedImages) {
            this.packer.addImage(imageData.img, imageData.name);
        }

        // 执行打包
        const success = this.packer.pack();

        if (success) {
            this.renderAtlas();
            this.updateStats();
            this.enableExportButtons();
        } else {
            alert('打包失败');
        }
    }

    /**
     * 渲染图集到画布（预览用，带网格线）
     */
    renderAtlas() {
        const result = this.packer.getResult();

        // 设置画布尺寸
        this.canvas.width = result.width;
        this.canvas.height = result.height;

        // 清空画布（保留透明背景）
        this.ctx.clearRect(0, 0, result.width, result.height);

        // 绘制透明网格背景（用于预览透明图片）
        this.drawTransparentBackground(result.width, result.height);

        // 绘制所有图片
        for (let item of result.images) {
            this.ctx.drawImage(item.img, item.x, item.y, item.width, item.height);

            // 绘制边框（仅预览用）
            this.ctx.strokeStyle = '#ff000033';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(item.x, item.y, item.width, item.height);
        }

        // 隐藏空状态
        this.emptyState.classList.add('hidden');
    }

    /**
     * 绘制透明背景网格（仅用于预览）
     */
    drawTransparentBackground(width, height) {
        const gridSize = 20;
        this.ctx.fillStyle = '#f0f0f0';

        for (let y = 0; y < height; y += gridSize) {
            for (let x = 0; x < width; x += gridSize) {
                if ((x / gridSize + y / gridSize) % 2 === 0) {
                    this.ctx.fillRect(x, y, gridSize, gridSize);
                }
            }
        }
    }

    /**
     * 渲染图集到临时画布（导出用，不带网格线，保留透明）
     */
    renderAtlasForExport() {
        const result = this.packer.getResult();

        // 创建临时画布
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = result.width;
        tempCanvas.height = result.height;
        const tempCtx = tempCanvas.getContext('2d');

        // 清空画布，保留透明背景
        tempCtx.clearRect(0, 0, result.width, result.height);

        // 只绘制图片，不绘制边框和背景
        for (let item of result.images) {
            tempCtx.drawImage(item.img, item.x, item.y, item.width, item.height);
        }

        return tempCanvas;
    }

    /**
     * 更新统计信息
     */
    updateStats() {
        const result = this.packer.getResult();

        let statsText = `尺寸: ${result.width} x ${result.height}`;

        if (result.gridInfo) {
            statsText += ` (${result.gridInfo.columns}列 x ${result.gridInfo.rows}行)`;
        }

        this.atlasSizeDisplay.textContent = statsText;
        this.imageCountDisplay.textContent = `图片: ${result.images.length}`;
        this.efficiencyDisplay.textContent = `利用率: ${result.efficiency}%`;
    }

    /**
     * 清空画布
     */
    clearCanvas() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.emptyState.classList.remove('hidden');

        this.atlasSizeDisplay.textContent = '尺寸: 0 x 0';
        this.imageCountDisplay.textContent = '图片: 0';
        this.efficiencyDisplay.textContent = '利用率: 0%';
    }

    /**
     * 启用导出按钮
     */
    enableExportButtons() {
        this.exportPngBtn.disabled = false;
        this.exportJsonBtn.disabled = false;
        this.exportAllBtn.disabled = false;
    }

    /**
     * 禁用导出按钮
     */
    disableExportButtons() {
        this.exportPngBtn.disabled = true;
        this.exportJsonBtn.disabled = true;
        this.exportAllBtn.disabled = true;
    }

    /**
     * 导出PNG（不带网格线，保留透明）
     */
    exportPNG() {
        // 使用临时画布渲染（无边框，保留透明）
        const exportCanvas = this.renderAtlasForExport();

        exportCanvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'atlas.png';
            a.click();
            URL.revokeObjectURL(url);
        });
    }

    /**
     * 导出JSON
     */
    exportJSON() {
        const jsonData = this.packer.exportJSON();
        const jsonStr = JSON.stringify(jsonData, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'atlas.json';
        a.click();
        URL.revokeObjectURL(url);
    }

    /**
     * 导出全部（PNG + JSON）
     */
    exportAll() {
        this.exportPNG();
        setTimeout(() => {
            this.exportJSON();
        }, 100);
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.app = new TexturePackerApp();
});
