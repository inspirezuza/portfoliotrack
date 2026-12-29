import { build } from "esbuild";

// The standalone demo uses the app's domain logic without a backend. Emit
// classic scripts so opening public/test.html locally also works without HTTP.
for (const [name, globalName] of [
  ["core", "DemoCore"],
  ["excel", "DemoExcel"],
]) {
  const result = await build({
    entryPoints: [`src/demo/${name}.ts`],
    outfile: `public/test/generated/${name}.js`,
    format: "iife",
    globalName,
    bundle: true,
    platform: "browser",
    minify: true,
    target: "es2022",
    metafile: true,
    legalComments: "inline",
  });
  for (const input of Object.keys(result.metafile.inputs)) {
    if (/src\/lib\/(auth\/|db\/(runtime|client|schema))|yahoo-finance2|@neondatabase/.test(input)) {
      throw new Error(`Server dependency in demo bundle: ${input}`);
    }
  }
}
