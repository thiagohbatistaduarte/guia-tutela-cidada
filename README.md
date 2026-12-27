# Guia de Tutela Cidadã de Áreas Verdes

App web (PWA) que adapta para o celular o Guia de Tutela Cidadã: seis etapas, fluxograma interativo,
lista de tarefas marcável, glossário e modelos de documentos preenchíveis. Site estático, sem dependências.

- Conteúdo: `data.js` (gerado a partir do Apêndice B)
- Lógica: `app.js` (guia) e `registro.js` (registro da área, fotos e relatório) · Estilo: `style.css`
- Textos-padrão do relatório (fundamentos jurídicos, casos, pedidos): `textos.js`
- Mapa: Leaflet 1.9.4 (leaflet.js, leaflet.css e imagens na raiz), satélite da Esri, busca de endereço no OpenStreetMap (Nominatim). Fotos e registros ficam no IndexedDB do aparelho.
- Funciona offline depois do primeiro acesso (`sw.js`). Ao alterar arquivos, aumente o número em `tutela-v3` no `sw.js` (v3, v4...).

Normas vigentes em dezembro de 2026. Não substitui orientação jurídica.
