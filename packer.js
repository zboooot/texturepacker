/**
 * Texture Packer - 简化版
 * 只保留网格布局，自动适配尺寸
 */

class TexturePacker {
    constructor(options = {}) {
        this.padding = options.padding || 2;
        this.gridColumns = options.gridColumns || 0; // 0表示自动
        this.gridRows = options.gridRows || 0; // 0表示自动

        this.images = [];
        this.packed = [];
        this.atlasWidth = 0;
        this.atlasHeight = 0;
    }

    /**
     * 添加图片
     */
    addImage(img, name) {
        this.images.push({
            img: img,
            name: name,
            width: img.width,
            height: img.height
        });
    }

    /**
     * 排序图片（按名称）
     */
    sortImages() {
        this.images.sort((a, b) => a.name.localeCompare(b.name));
    }

    /**
     * 执行打包 - 网格布局
     */
    pack() {
        if (this.images.length === 0) {
            return false;
        }

        this.sortImages();
        this.packed = [];

        const imageCount = this.images.length;

        // 找出最大图片尺寸
        let maxWidth = 0;
        let maxHeight = 0;
        for (let img of this.images) {
            maxWidth = Math.max(maxWidth, img.width);
            maxHeight = Math.max(maxHeight, img.height);
        }

        // 单元格尺寸（包含padding）
        const cellWidth = maxWidth + this.padding * 2;
        const cellHeight = maxHeight + this.padding * 2;

        // 确定行列数
        let columns, rows;

        if (this.gridColumns > 0 && this.gridRows > 0) {
            // 手动指定
            columns = this.gridColumns;
            rows = this.gridRows;
        } else if (this.gridColumns > 0) {
            // 只指定列数
            columns = this.gridColumns;
            rows = Math.ceil(imageCount / columns);
        } else if (this.gridRows > 0) {
            // 只指定行数
            rows = this.gridRows;
            columns = Math.ceil(imageCount / rows);
        } else {
            // 自动计算 - 尽量接近正方形
            columns = Math.ceil(Math.sqrt(imageCount));
            rows = Math.ceil(imageCount / columns);
        }

        console.log(`打包 ${imageCount} 张图片`);
        console.log(`最大图片尺寸: ${maxWidth}x${maxHeight}`);
        console.log(`单元格尺寸: ${cellWidth}x${cellHeight}`);
        console.log(`网格布局: ${columns}列 x ${rows}行`);

        // 计算画布尺寸（不强制2的幂次，精确计算）
        this.atlasWidth = columns * cellWidth;
        this.atlasHeight = rows * cellHeight;

        console.log(`画布尺寸: ${this.atlasWidth}x${this.atlasHeight}`);

        // 排列图片
        for (let i = 0; i < imageCount; i++) {
            const imageData = this.images[i];
            const col = i % columns;
            const row = Math.floor(i / columns);

            // 计算位置（图片在单元格中居中）
            const x = col * cellWidth + this.padding;
            const y = row * cellHeight + this.padding;

            this.packed.push({
                ...imageData,
                x: x,
                y: y
            });
        }

        this.gridInfo = { columns, rows, cellWidth, cellHeight };
        return true;
    }

    /**
     * 获取打包结果
     */
    getResult() {
        return {
            width: this.atlasWidth,
            height: this.atlasHeight,
            images: this.packed,
            efficiency: this.calculateEfficiency(),
            gridInfo: this.gridInfo
        };
    }

    /**
     * 计算空间利用率
     */
    calculateEfficiency() {
        if (this.atlasWidth === 0 || this.atlasHeight === 0) {
            return 0;
        }

        const totalImageArea = this.packed.reduce((sum, item) => {
            return sum + item.width * item.height;
        }, 0);

        const atlasArea = this.atlasWidth * this.atlasHeight;
        return ((totalImageArea / atlasArea) * 100).toFixed(2);
    }

    /**
     * 导出JSON数据
     */
    exportJSON() {
        const frames = {};

        for (let item of this.packed) {
            frames[item.name] = {
                frame: {
                    x: item.x,
                    y: item.y,
                    w: item.width,
                    h: item.height
                },
                rotated: false,
                trimmed: false,
                spriteSourceSize: {
                    x: 0,
                    y: 0,
                    w: item.width,
                    h: item.height
                },
                sourceSize: {
                    w: item.width,
                    h: item.height
                }
            };
        }

        return {
            frames: frames,
            meta: {
                app: "Texture Packer",
                version: "2.0",
                image: "atlas.png",
                format: "RGBA8888",
                size: {
                    w: this.atlasWidth,
                    h: this.atlasHeight
                },
                scale: 1
            }
        };
    }
}
