# OT Tableau Studio

[ブラウザで開く](https://nebrew.github.io/OT_Tableau_Studio/) · [ライセンス全文](LICENSE.md)

最適性理論のタブローを作成し、制約序列と勝者の関係を調べるオフラインツール。

## 使い方

1. [index.html](index.html) をダウンロードし、ブラウザで開く。ビルドやサーバーは不要。
2. 基底形・候補・制約と違反数を編集し、序列を変更して勝者を確認する。
3. 作業を移す前に「JSONを保存」でバックアップする。別のファイル名や保存場所ではブラウザの保存内容を引き継げない場合がある。「JSONを読込」は現在のデータを置き換える。

## v9.7 制約ライブラリ

「制約ライブラリ」→「制約を登録」で制約名を入力します。定義、分野、著者、文献名、掲載ページ、メモは任意です。登録した項目を選択し、「現在のタブローへ採用」を押すと、違反数がすべて0の列が追加されます。ライブラリを編集・削除しても採用時の出典と違反数は変わりません。

初期状態は0件です。旧版で保存したライブラリが同じブラウザの保存領域にある場合は「旧版の保存データを読み込む」から取り込めます。旧版の保存領域は保持されます。旧版のライブラリJSONも読み込めます。読み込みは現在のライブラリを置き換えるため、事前にライブラリJSONを保存してください。

タブローとライブラリは別々に保存します。ライブラリJSONと採用後のタブローJSONには個人用メモも含まれるため、共有前に内容を確認してください。

## 開発

- 本体は index.html に集約する。単一ファイルでのオフライン動作と既存JSONの互換性を保つ。
- [v9.6の仕様書](docs/OT_Tableau_Studio_v9_6_spec.txt) と [導入時の原版](https://github.com/Nebrew/OT_Tableau_Studio/tree/c8beb61ed2ecb5c57cb9c3862163b6e60bd6853c) を比較の基準にする。
- main から作業ブランチを切り、変更内容と検証結果をPRに記載する。研究データはコミットしない。
- 評価は evaluate、JSONの整形は normalize、画面描画は render、タブローの画像保存は exportImage から追える。

## テスト

Node.js 20以降でリポジトリ直下から `node tests/core.mjs` を実行する。外部パッケージは不要。HTML内の構文、IPAを含むJSON、制約序列変更による勝者の交替、制約IDの重複拒否を確認する。イベント登録位置を変更した場合はテスト側の切り出し位置も確認する。

ブラウザでの編集・保存・再読込とSVG・PNGの出力は、別途Python環境で次を実行する。

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/smoke.py
```

既存のChromiumを使う場合は環境変数 CHROMIUM に実行ファイルの絶対パスを指定できる。画像の見た目は、出力を開いてIPAの結合記号と罫線の位置を確認する。

## ライセンスと連絡先

OT Tableau Studio v9.7 · © 2026 Daisuke SAKUMOTO  
[Research Tool Sharing License 1.0](LICENSE.md) を適用します。利用者の登録データや第三者の著作物は対象外です。

問い合わせ窓口：sakumoto.daisuke.p60[at]kyoto-u.jp
