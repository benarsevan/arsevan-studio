/** Açılış penceresinde sisteme göre değişen sözler. Windows'ta Arsevan-Studio dosyasına çift tıklanır ve siyah pencere açılır; macOS ve Linux'ta program terminalde npm start ile açılır. */
export const acilisSozleri = (platform = process.platform) => (platform === 'win32' ? {
  yenidenAc: 'Yeniden açmak için Arsevan-Studio dosyasına çift tıkla.',
  baskaKopya: 'Onun siyah penceresini kapat, sonra buradaki Arsevan-Studio dosyasına yeniden çift tıkla.',
  baskaKopyaBekle: '10 dakika sonra buradaki Arsevan-Studio dosyasına yeniden çift tıkla.',
  eskiBekle: '10 dakika sonra Arsevan-Studio dosyasına yeniden çift tıkla.',
  eskiyiKapat: ['Önce eski siyah pencereyi ve tarayıcıdaki sayfasını kapat.', 'Sonra Arsevan-Studio dosyasına yeniden çift tıkla.'],
  kapatabilirsin: 'Bu siyah pencereyi kapatabilirsin, program açık kalır.',
  hazirlaniyor: "Arsevan Studio'yu zaten açtın, öbür siyah pencerede hazırlanıyor.",
  acikBirak: 'Bu siyah pencereyi kapatırsan program da kapanır. İstersen küçült.',
} : {
  yenidenAc: 'Yeniden açmak için bu klasörde npm start çalıştır.',
  baskaKopya: 'Onun terminal penceresini kapat, sonra bu klasörde yeniden npm start çalıştır.',
  baskaKopyaBekle: '10 dakika sonra bu klasörde yeniden npm start çalıştır.',
  eskiBekle: '10 dakika sonra bu klasörde yeniden npm start çalıştır.',
  eskiyiKapat: ['Önce eski terminal penceresini ve tarayıcıdaki sayfasını kapat.', 'Sonra bu klasörde yeniden npm start çalıştır.'],
  kapatabilirsin: 'Bu terminal penceresini kapatabilirsin, program açık kalır.',
  hazirlaniyor: "Arsevan Studio'yu zaten açtın, öbür terminal penceresinde hazırlanıyor.",
  acikBirak: 'Bu terminal penceresini kapatırsan program da kapanır. İstersen küçült.',
});
