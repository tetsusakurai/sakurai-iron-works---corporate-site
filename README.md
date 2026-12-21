<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/temp/1

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## 黒染め受注・管理画面

加工受注（黒染め）の申込フォーム・管理画面のセットアップは [ORDERS_README.md](ORDERS_README.md) を参照してください。

`server/.env` を過去にコミットしていた場合は、**履歴の削除だけでなく秘密値のローテーション**が必要です（詳細は ORDERS_README.md）。
