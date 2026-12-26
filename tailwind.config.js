// Styly webu. Sestavení: ./build-css.sh (při nasazení se spouští automaticky)
const sans = ['Inter', 'sans-serif'];
const sets = {
    home: {
        content: ['index.html', 'dekuji.html'],
        extend: { fontFamily: { sans }, colors: { primary: '#0f172a', secondary: '#f97316' } },
    },
    pages: {
        content: ['konec-windows-10.html', 'samsung-oznameni.html', 'zasady.html'],
        extend: { fontFamily: { sans }, colors: { primary: '#0f172a', secondary: '#ea580c', accent: '#38bdf8' } },
    },
    admin: {
        content: ['admin/index.html'],
        extend: { fontFamily: { sans } },
    },
};
const { content, extend } = sets[process.env.CSS_SET];
module.exports = { content, theme: { extend } };
