# RMMT Admin (React + Shadcn)

管理端前端：React 18 + TypeScript + Shadcn/UI，对接 RMMT-API 的 `/api/admin` 接口。问卷设计为按题目存储，支持题目级增删改与拖拽排序。

## 运行

### 1. 后端

确保 RMMT-API 已启动（默认端口 5001）：

```bash
cd ../RMMT-API
python app.py
```

### 2. 前端

```bash
cd RMMT-Admin-React
cp .env.example .env
# 如需要可编辑 .env 中的 VITE_API_URL（默认 http://localhost:5001）
npm install
npm run dev
```

浏览器打开开发服务器地址（如 http://localhost:5173），使用管理员邮箱与密码登录。

## 功能

- **登录**：`POST /api/admin/login`（email + password）
- **仪表盘**：问卷题目数、学生数、已完成问卷数、队伍数
- **学生管理**：列表（筛选已完成问卷）、批量导入、编辑、代填问卷
- **队伍管理**：列表、新建、移出学生、删除队伍
- **问卷设计**：按题目维护，左侧添加题型，中间列表拖拽排序，右侧属性编辑；单题增删改与后端题目级接口一致，不影响已填答案
- **系统设置**：键值列表编辑并保存
- **一键重置**：输入当前管理员密码后清空学生、队伍、问卷答案等

## 技术栈

- Vite + React 18 + TypeScript
- React Router 6
- Shadcn/UI（Radix + Tailwind）
- Axios（JWT 认证）
- @dnd-kit（问卷题目拖拽排序）

## 环境变量

| 变量 | 说明 |
|------|------|
| VITE_API_URL | 后端 API 根地址，如 `http://localhost:5001`（请求会发往 `VITE_API_URL/api/admin`） |

<!-- commit-test: 2026-06-02 -->
