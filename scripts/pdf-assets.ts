import { createReadStream, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';

const require = createRequire(import.meta.url);
const packageDir = dirname(require.resolve('pdfjs-dist/package.json'));

export function pdfAssets(): Plugin {
	const assets = new Map(
		['cmaps', 'standard_fonts'].flatMap((directory) =>
			readdirSync(join(packageDir, directory)).map((name) => [
				`pdf-assets/${directory}/${name}`,
				join(packageDir, directory, name)
			])
		)
	);
	return {
		name: 'qanchor-pdf-assets',
		configureServer(server) {
			server.middlewares.use((req, res, next) => {
				const file = assets.get(req.url?.split('?')[0].slice(1) ?? '');
				if (!file) return next();
				res.setHeader('Content-Type', 'application/octet-stream');
				createReadStream(file).on('error', next).pipe(res);
			});
		},
		generateBundle() {
			if (this.environment.name !== 'client') return;
			for (const [fileName, file] of assets) {
				this.emitFile({ type: 'asset', fileName, source: readFileSync(file) });
			}
		}
	};
}
