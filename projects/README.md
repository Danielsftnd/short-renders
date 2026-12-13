# projects/

Satu folder per short, nama folder = nilai `project` di `queue.json`.
Isi folder sama seperti zip Colab proyek itu:

```
projects/<nama>/
  src/
    index.ts        registerRoot
    Root.tsx        <Composition id="..." durationInFrames fps width height>
    videos/...      adegan three.js
  public/           (bila ada aset)
  remotion.config.ts
  tsconfig.json
```

Tidak perlu `package.json`/`node_modules` per proyek: dependensi bersama
dari `package.json` root repo (versi sama dengan proyek nyata
`shorts/ibu-foto-wisuda`). Contoh `package.json` proyek asli disimpan sebagai
`package.json.example` di folder ini untuk referensi versi.
