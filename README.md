# Texture Packer - 序列帧合成工具

一个强大的网页版纹理图集打包工具，专为 Unity 特效贴图设计。可以将多张序列图按顺序合成为一张大图，并生成配套的 JSON 数据文件。

## 功能特点

- **智能打包算法**：采用 MaxRects BSSF 算法，实现高效的矩形打包，空间利用率高
- **序列图管理**：支持批量上传、拖拽上传、按名称自动排序
- **灵活配置**：
  - 自定义图集最大尺寸（256-8192px）
  - 可调整图片间距（padding）
  - 多种排序方式（名称、宽度、高度、面积）
  - 支持 2 的幂次尺寸输出
  - 实验性旋转优化功能
- **实时预览**：即时查看打包效果和空间利用率
- **多格式导出**：
  - PNG 格式的合成图集
  - Unity 兼容的 JSON 数据文件
  - 一键导出全部文件

## 快速开始

### 本地运行

1. 克隆或下载本项目
2. 用浏览器打开 `index.html` 文件
3. 开始使用！

不需要任何构建工具或服务器，直接在浏览器中运行。

### 使用步骤

1. **上传图片**
   - 点击上传区域或拖拽图片文件
   - 支持多张图片同时上传
   - 图片会自动按文件名排序

2. **调整设置**
   - 设置图集最大尺寸（建议 2048x2048 或 4096x4096）
   - 调整图片间距（推荐 2-4px 避免渗色）
   - 选择排序方式（序列帧建议使用"按名称"）
   - 勾选"尺寸为2的幂"以适配 Unity

3. **打包预览**
   - 点击"开始打包"按钮
   - 查看实时预览和空间利用率
   - 可以继续调整设置重新打包

4. **导出文件**
   - 导出 PNG：保存合成的图集图片
   - 导出 JSON：保存帧数据（包含每张图片的位置和尺寸）
   - 导出全部：同时导出 PNG 和 JSON

## JSON 数据格式

导出的 JSON 文件采用标准的纹理图集格式，与 Unity 的 Sprite Atlas 兼容：

```json
{
  "frames": {
    "image1.png": {
      "frame": { "x": 0, "y": 0, "w": 256, "h": 256 },
      "rotated": false,
      "trimmed": false,
      "spriteSourceSize": { "x": 0, "y": 0, "w": 256, "h": 256 },
      "sourceSize": { "w": 256, "h": 256 }
    }
  },
  "meta": {
    "app": "Texture Packer",
    "version": "1.0",
    "image": "atlas.png",
    "format": "RGBA8888",
    "size": { "w": 2048, "h": 2048 },
    "scale": 1
  }
}
```

## Unity 使用指南

### 导入图集

1. 将导出的 `atlas.png` 和 `atlas.json` 放入 Unity 项目的 `Assets` 目录
2. 选中 `atlas.png`，在 Inspector 中设置：
   - Texture Type: Sprite (2D and UI)
   - Sprite Mode: Multiple
   - 点击 "Apply"

### 使用脚本加载

```csharp
using UnityEngine;
using System.Collections.Generic;

public class AtlasLoader : MonoBehaviour
{
    public Texture2D atlasTexture;
    public TextAsset atlasJson;

    void Start()
    {
        LoadAtlas();
    }

    void LoadAtlas()
    {
        var data = JsonUtility.FromJson<AtlasData>(atlasJson.text);

        foreach (var frame in data.frames)
        {
            string spriteName = frame.Key;
            var frameData = frame.Value;

            // 创建 Sprite
            Rect rect = new Rect(
                frameData.frame.x,
                atlasTexture.height - frameData.frame.y - frameData.frame.h,
                frameData.frame.w,
                frameData.frame.h
            );

            Sprite sprite = Sprite.Create(
                atlasTexture,
                rect,
                new Vector2(0.5f, 0.5f)
            );

            // 使用 sprite...
        }
    }
}

[System.Serializable]
public class AtlasData
{
    public Dictionary<string, FrameData> frames;
    public MetaData meta;
}

[System.Serializable]
public class FrameData
{
    public RectData frame;
    public bool rotated;
    public RectData spriteSourceSize;
    public SizeData sourceSize;
}

[System.Serializable]
public class RectData
{
    public int x, y, w, h;
}

[System.Serializable]
public class SizeData
{
    public int w, h;
}

[System.Serializable]
public class MetaData
{
    public string app;
    public string version;
    public string image;
    public SizeData size;
}
```

## 技术细节

### 打包算法

使用 **MaxRects BSSF (Best Short Side Fit)** 算法：

1. 将图片按指定方式排序（面积、宽度、高度等）
2. 维护一个空闲矩形列表
3. 对每张图片，找到最适合的空闲矩形位置
4. 放置图片后，分割空闲矩形，并移除被包含的矩形
5. 重复直到所有图片打包完成

这种算法能够达到 80-95% 的空间利用率，明显优于简单的行列排列。

### 浏览器兼容性

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

需要支持 ES6+ 和 Canvas API。

## 最佳实践

### 序列帧命名

为了确保序列帧按正确顺序排列，建议使用以下命名格式：

```
effect_001.png
effect_002.png
effect_003.png
...
effect_099.png
```

使用固定位数的数字编号，左侧补零。

### 图集尺寸选择

- **移动端**：建议 2048x2048 或更小
- **PC/主机**：可使用 4096x4096
- **WebGL**：建议 2048x2048

始终勾选"尺寸为2的幂"以获得最佳性能。

### Padding 设置

- **最小值**：2px（防止相邻 sprite 渗色）
- **推荐值**：4px（更安全）
- **特殊情况**：如果使用 mipmap，需要更大的 padding

### 性能优化

- 压缩相似的序列帧以减少总图片数
- 移除不必要的透明边缘
- 使用合适的图片格式（PNG-8 vs PNG-24）

## 常见问题

**Q: 为什么打包失败？**
A: 可能是图集尺寸太小无法容纳所有图片。尝试增加最大宽度/高度，或减少图片数量。

**Q: 如何保证序列帧顺序？**
A: 使用"按名称"排序，并确保文件名包含带前导零的数字编号。

**Q: 导出的 JSON 能直接在 Unity 中使用吗？**
A: JSON 提供了帧数据，需要编写简单的加载脚本（参考上方示例代码）。

**Q: 支持压缩纹理格式吗？**
A: 导出的是标准 PNG，可在 Unity 中设置压缩格式（如 ETC2、ASTC 等）。

## 开发计划

- [ ] 支持图片裁剪（去除透明边缘）
- [ ] 添加更多导出格式（Unity Asset、Cocos2d 等）
- [ ] 支持动画预览
- [ ] 批量处理多个图集

## 许可证

MIT License

## 联系方式

如有问题或建议，欢迎提出 Issue。
