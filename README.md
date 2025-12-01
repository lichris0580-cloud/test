# 发文流程编辑页面

一个智能的发文流程编辑页面，支持从粘贴文本中自动识别并填充表单字段。

## 功能特性

- 📝 **左右分栏布局**：左侧表单填写，右侧正文编辑
- 📋 **粘贴检测**：自动检测粘贴操作
- 🤖 **AI字段识别**：智能识别粘贴文本中的字段信息
- ✨ **智能提示**：识别完成后显示可填充字段图标
- 🎯 **一键填充**：点击按钮快速填充字段
- 🎨 **智能格式调整**：自动格式化文档标题、段落、列表等
- 📄 **富文本编辑**：支持标题加粗居中、段落缩进等格式
- ⚡ **扫描动画效果**：格式调整时显示扫描线动画，提供视觉反馈

## 技术栈

- React 18
- TypeScript
- Vite
- CSS3

## 安装和运行

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

## 使用说明

1. 在右侧编辑器中粘贴文本内容
2. 系统会自动检测粘贴操作
3. 检查左侧表单中未填写的必填字段
4. 调用AI服务识别文本中的字段信息
5. 识别完成后，分组标题旁会显示✨图标
6. 点击图标查看可填充字段列表，支持单个或批量填充

## 技术实现

### 粘贴操作捕捉机制

#### 1. 事件监听（EditorPanel.tsx）

在文本编辑器的 `<textarea>` 元素上绑定 `onPaste` 事件处理器：

```typescript
<textarea
  onPaste={handlePaste}
  // ...其他属性
/>
```

#### 2. 粘贴事件处理函数

```typescript
const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
  // 从剪贴板获取纯文本内容
  const pastedText = e.clipboardData.getData('text');
  
  // 验证文本不为空
  if (pastedText.trim()) {
    // 触发父组件的粘贴回调
    onPaste(pastedText);
  }
};
```

**关键技术点：**
- 使用 `React.ClipboardEvent<HTMLTextAreaElement>` 类型定义事件
- `e.clipboardData.getData('text')` 获取纯文本（忽略格式）
- 通过 `trim()` 过滤空白内容

#### 3. 事件传递流程

```
用户粘贴操作
    ↓
EditorPanel.handlePaste (捕捉事件)
    ↓
提取剪贴板文本
    ↓
调用 onPaste(pastedText) 回调
    ↓
TextEditor.handlePaste (主组件处理)
```

### 处理流程详解

#### 阶段1：事件触发（TextEditor.tsx）

```typescript
const handlePaste = useCallback(async (pastedText: string) => {
  // 1. 检查哪些必填字段为空
  const emptyFields = fields.filter(f => !f.value && f.required);
  
  // 2. 设置粘贴检测状态（用于UI反馈）
  setPasteDetected(true);
  
  // 3. 如果所有必填字段都已填写，直接返回
  if (emptyFields.length === 0) {
    setTimeout(() => setPasteDetected(false), 3000);
    return;
  }

  // 4. 开始处理流程
  setIsProcessing(true);
  setFillableFields([]); // 清空之前的识别结果
  // ...
}, [fields]);
```

#### 阶段2：AI服务调用

```typescript
try {
  // 调用AI服务识别文本中的字段信息
  const results = await extractFieldInfo(pastedText, emptyFields);
  
  // 转换识别结果为可填充字段格式
  const newFillableFields: FillableField[] = results.map(result => {
    const field = fields.find(f => f.id === result.fieldId);
    return {
      fieldId: result.fieldId,
      label: field?.label || result.fieldId,
      extractedValue: result.extractedValue,
      confidence: result.confidence
    };
  });

  setFillableFields(newFillableFields);
} catch (error) {
  console.error('AI识别失败:', error);
} finally {
  setIsProcessing(false);
  setTimeout(() => setPasteDetected(false), 3000);
}
```

#### 阶段3：AI服务实现（aiService.ts）

当前使用模拟实现，通过正则表达式匹配字段：

```typescript
export async function extractFieldInfo(
  text: string,
  emptyFields: FormField[]
): Promise<AIExtractionResult[]> {
  // 模拟API调用延迟（1.5秒）
  await new Promise(resolve => setTimeout(resolve, 1500));

  const results: AIExtractionResult[] = [];

  // 遍历每个空字段，尝试从文本中提取信息
  emptyFields.forEach(field => {
    let extractedValue: string | null = null;
    let confidence = 0;

    // 根据字段类型使用不同的匹配规则
    switch (field.id) {
      case 'title':
        // 匹配标题：查找"标题："或"题目："后的内容
        const titleMatch = text.match(/(?:标题|题目)[：:]\s*(.+)/i);
        if (titleMatch) {
          extractedValue = titleMatch[1].trim();
          confidence = 0.8;
        }
        break;
      // ... 其他字段的匹配规则
    }

    // 只返回置信度大于0.6的结果
    if (extractedValue && confidence > 0.6) {
      results.push({
        fieldId: field.id,
        extractedValue,
        confidence
      });
    }
  });

  return results;
}
```

**实际项目集成：**

替换为真实的AI API调用：

```typescript
export async function extractFieldInfo(
  text: string,
  emptyFields: FormField[]
): Promise<AIExtractionResult[]> {
  const response = await fetch('/api/ai/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      fields: emptyFields.map(f => ({ 
        id: f.id, 
        label: f.label 
      }))
    })
  });
  
  if (!response.ok) {
    throw new Error('AI服务调用失败');
  }
  
  return response.json();
}
```

#### 阶段4：UI反馈更新

**状态管理：**
- `isProcessing`: 标识AI识别进行中
- `pasteDetected`: 标识已检测到粘贴操作
- `fillableFields`: 存储识别出的可填充字段列表

**UI更新流程：**

1. **识别中状态**：在表单面板标题下方显示"正在识别文本中的字段信息..."
2. **识别完成**：显示"✓ 识别完成，发现 X 个可填充字段"
3. **图标提示**：在包含可填充字段的分组标题旁显示 ✨ 图标
4. **下拉菜单**：点击图标显示可填充字段列表，支持单个或批量填充

### 状态流转图

```
用户粘贴文本
    ↓
[粘贴检测] pasteDetected = true
    ↓
检查空字段 → 有空字段？
    ├─ 否 → 3秒后隐藏提示
    └─ 是 → [开始处理] isProcessing = true
            ↓
        调用AI服务
            ↓
        [识别完成] isProcessing = false
            ↓
        更新 fillableFields
            ↓
        显示识别图标 ✨
            ↓
        用户点击图标 → 显示填充菜单
            ↓
        用户选择填充 → 更新字段值
            ↓
        移除已填充字段的提示
```

### 关键技术细节

1. **事件冒泡处理**：粘贴事件会正常冒泡，文本会正常插入到textarea中
2. **异步处理**：使用 `async/await` 处理AI服务调用
3. **错误处理**：使用 `try-catch` 捕获AI服务调用异常
4. **状态清理**：填充后自动移除对应的可填充提示
5. **性能优化**：使用 `useCallback` 避免不必要的函数重建

## 字段配置

当前支持的表单字段分为两个分组：

**发文类型：**
- 所在公司（必填，下拉选择）
- 所在部门（必填，下拉选择）
- 集团外发文（必填，单选）
- 发文层级（必填，单选）
- 使用公章（必填，单选）
- 紧急程度（必填，下拉选择）
- 一级类型（可选，下拉选择）
- 二级类型（可选，下拉选择）
- 文种（可选，下拉选择）

**基础信息：**
- 标题（必填，文本输入）
- 密级（必填，下拉选择）
- 拟稿人（必填，只读）
- 附件标题（可选，文本输入）
- 备注（可选，多行文本）

## AI服务集成

当前使用模拟的AI服务（`src/services/aiService.ts`），实际使用时需要：

1. 替换 `extractFieldInfo` 函数中的模拟逻辑
2. 调用真实的AI API端点
3. 根据实际API返回格式调整数据结构

示例：
```typescript
export async function extractFieldInfo(
  text: string,
  emptyFields: FormField[]
): Promise<AIExtractionResult[]> {
  const response = await fetch('/api/ai/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, fields: emptyFields })
  });
  return response.json();
}
```

## 格式调整扫描动画

格式调整功能在用户点击"格式调整"按钮后，会显示一个从上到下移动的扫描线动画，提供清晰的视觉反馈，让用户知道系统正在处理文档格式。

### 实现原理

扫描动画**不是独立插件**，而是使用纯 CSS 实现的，无需额外依赖。该动画通过 CSS `@keyframes` 和 `animation` 属性实现，性能优异且易于维护。

#### 1. HTML 结构

在编辑器内容区域添加覆盖层和扫描线：

```tsx
<div className="editor-content">
  <div ref={editorRef} className="editor-textarea" contentEditable />
  {isFormatting && (
    <div className="format-scan-overlay">
      <div className="format-scan-line"></div>
    </div>
  )}
</div>
```

#### 2. CSS 样式实现

**覆盖层容器**（`.format-scan-overlay`）：
- 使用 `position: absolute` 覆盖整个编辑器区域
- `pointer-events: none` 确保不阻挡用户交互
- `z-index: 1` 确保显示在编辑器内容之上

**扫描线**（`.format-scan-line`）：
- 高度 2px 的横线
- 使用半透明蓝色背景 `rgba(0, 105, 172, 0.4)`
- 通过多层 `box-shadow` 实现从近到远的阴影效果，增强视觉深度

**关键代码**（`src/components/EditorPanel.css`）：

```css
.format-scan-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 1;
}

.format-scan-line {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: rgba(0, 105, 172, 0.4);
  box-shadow: 
    0 2px 8px rgba(0, 105, 172, 0.2),
    0 4px 16px rgba(0, 105, 172, 0.15),
    0 8px 24px rgba(0, 105, 172, 0.1);
  animation: scanAnimation 2.5s ease-in-out infinite;
}
```

#### 3. CSS 动画

使用 `@keyframes` 定义扫描动画：

```css
@keyframes scanAnimation {
  0% {
    top: 0;
    opacity: 0;
  }
  5% {
    opacity: 1;
  }
  95% {
    opacity: 1;
  }
  100% {
    top: 100%;
    opacity: 0;
  }
}
```

**动画特点：**
- 从顶部（`top: 0`）移动到底部（`top: 100%`）
- 使用 `ease-in-out` 缓动函数，使动画更自然
- 持续时间 2.5 秒，循环播放（`infinite`）
- 在开始和结束时淡入淡出（`opacity` 变化）

#### 4. 视觉效果

- **扫描线**：2px 高的横线，半透明蓝色
- **阴影效果**：三层阴影，从近到远逐渐变淡，营造深度感
- **动画流畅度**：使用 `ease-in-out` 缓动，避免生硬的线性移动

### 使用场景

扫描动画在以下场景自动显示：
- 用户点击"格式调整"按钮
- 系统开始处理文档格式（`isFormatting = true`）
- 处理完成后自动隐藏（`isFormatting = false`）

**实际处理时间**：格式调整通常需要 5-7 秒完成，扫描动画会在此期间循环播放，提供持续的视觉反馈。

### 自定义配置

可以通过修改 CSS 变量来调整扫描效果：

```css
.format-scan-line {
  /* 调整扫描线颜色 */
  background: rgba(0, 105, 172, 0.4);
  
  /* 调整动画速度 */
  animation: scanAnimation 2.5s ease-in-out infinite;
  
  /* 调整阴影强度 */
  box-shadow: 
    0 2px 8px rgba(0, 105, 172, 0.2),
    0 4px 16px rgba(0, 105, 172, 0.15),
    0 8px 24px rgba(0, 105, 172, 0.1);
}
```

### 优势

1. **纯 CSS 实现**：无需 JavaScript 或第三方库，性能优异
2. **轻量级**：代码简洁，易于维护
3. **可定制**：通过 CSS 轻松调整颜色、速度、阴影等
4. **无障碍**：使用 `pointer-events: none` 不干扰用户操作
5. **视觉反馈清晰**：直观地告知用户系统正在处理
6. **循环播放**：使用 `infinite` 关键字实现循环动画，适合长时间处理场景

### 技术细节

- **颜色值**：`rgba(0, 105, 172, 0.4)` - 半透明蓝色，与项目主色调一致
- **动画时长**：2.5 秒/次，在 5-7 秒的处理时间内会循环 2-3 次
- **阴影层次**：三层 `box-shadow` 营造深度感，从近到远逐渐变淡
- **缓动函数**：`ease-in-out` 使动画更自然，避免生硬的线性移动

## 项目结构

```
src/
├── components/          # React组件
│   ├── FormPanel.tsx   # 左侧表单面板
│   ├── FormPanel.css
│   ├── EditorPanel.tsx # 右侧编辑器面板
│   ├── EditorPanel.css # 包含扫描动画样式
│   ├── FileInfoGroup.tsx
│   ├── RecognitionToast.tsx
│   └── ...
├── services/           # 服务层
│   ├── aiService.ts    # AI服务调用
│   ├── formatService.ts # 格式调整服务
│   └── ...
├── types/              # TypeScript类型定义
│   └── index.ts
├── TextEditor.tsx      # 主组件
├── TextEditor.css      # 主样式
└── main.tsx           # 入口文件
```


