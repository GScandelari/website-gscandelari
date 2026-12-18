// Liga cada post do blog ao serviço da home que tem a ver com o assunto dele.
// Os posts vêm do CMS e o conteúdo deles não é alterado: o link entra pelo
// template (post.njk). Post novo sem entrada aqui cai no mapa por tag e, se
// nenhuma tag bater, mostra só o convite genérico para conversar.
const services = {
  "landing-pages": { key: "service.lp.title", name: "Landing pages e SEO" },
  sistemas: { key: "service.systems.title", name: "Sistemas sob encomenda" },
  suporte: { key: "service.support.title", name: "Suporte técnico" },
  consultoria: { key: "service.consulting.title", name: "Consultoria técnica" },
};

const bySlug = {
  "o-triangulo-da-governanca-exponencial": "consultoria",
  "desenvolver-comunicacao-clara-e-assertiva-no-ambiente-de-trabalho": "consultoria",
  "entendimento-basico-sobre-cookies": "landing-pages",
  "integracao-cms-blog": "sistemas",
};

const byTag = {
  ITIL: "consultoria",
  COBIT: "consultoria",
  PBMOK: "consultoria",
  PMBOK: "consultoria",
  "gestão": "consultoria",
  projeto: "consultoria",
  suporte: "suporte",
  SEO: "landing-pages",
};

module.exports = { services, bySlug, byTag };
