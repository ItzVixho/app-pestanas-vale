import React, { useState, useEffect } from 'react';
import emailjs from '@emailjs/browser';
import { jsPDF } from "jspdf";
import { 
  Calendar, Clock, User, Home, Sparkles, ChevronRight, 
  ChevronDown, CheckCircle2, Phone, Lock, LogOut, 
  ArrowUpDown, Trash2, LayoutList, Palette, Star, ImageIcon, Download, MessageCircle
} from 'lucide-react';

// --- CONEXIÓN CON FIREBASE ---
import { db } from './firebase';
import { collection, addDoc, deleteDoc, doc, onSnapshot, query, orderBy } from 'firebase/firestore';

const getNext7Days = () => {
  const days = [];
  const date = new Date();
  const weekDays = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
  for (let i = 0; i < 7; i++) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const dayNum = String(date.getDate()).padStart(2, '0');
    
    days.push({
      id: `${year}-${month}-${dayNum}`,
      displayWeek: weekDays[date.getDay()],
      displayDay: date.getDate(),
      fullDate: date.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })
    });
    date.setDate(date.getDate() + 1);
  }
  return days;
};

const availableTimes = ['10:00', '11:00', '12:00', '13:00', '15:00', '16:00', '17:00', '18:00'];

const theme = {
  bg: '#FAF9F8', cardBg: '#FFFFFF', primary: '#BA9B9E', primaryDark: '#A38487', 
  secondary: '#C2B29F', textDark: '#3A3635', textLight: '#8A827F', border: '#EBE7E5',
  error: '#D9534F', whatsapp: '#25D366'
};

const styles = {
  container: { fontFamily: '"Montserrat", sans-serif', backgroundColor: theme.bg, color: theme.textDark, minHeight: '100vh', display: 'flex', flexDirection: 'column', width: '100%', maxWidth: '450px', margin: '0 auto', position: 'relative', overflowX: 'hidden', boxShadow: '0 0 20px rgba(0,0,0,0.03)' },
  welcomeScreen: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', padding: '20px', textAlign: 'center', backgroundColor: theme.cardBg, backgroundImage: 'radial-gradient(circle at 50% 0%, #FAF9F8 0%, #FFFFFF 100%)' },
  header: { backgroundColor: theme.cardBg, padding: '25px 20px 15px', textAlign: 'center', borderBottom: `1px solid ${theme.border}`, borderBottomLeftRadius: '20px', borderBottomRightRadius: '20px', marginBottom: '20px' },
  content: { padding: '0 20px', flex: 1, paddingBottom: '90px', width: '100%', boxSizing: 'border-box' },
  accordionCard: { backgroundColor: theme.cardBg, borderRadius: '12px', overflow: 'hidden' },
  accordionTitle: { margin: 0, fontSize: '1.05rem', fontWeight: '600', color: theme.textDark, fontFamily: '"Montserrat", sans-serif', textAlign: 'left' },
  navBar: { position: 'fixed', bottom: 0, width: '100%', maxWidth: '450px', backgroundColor: theme.cardBg, display: 'flex', justifyContent: 'space-around', padding: '15px 0', borderTop: `1px solid ${theme.border}`, zIndex: 1000, animation: 'slideUp 0.4s ease' },
  dateScroll: { display: 'flex', overflowX: 'auto', gap: '10px', paddingBottom: '10px', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' },
  timeGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' },
  categoryCard: { backgroundColor: theme.cardBg, border: `1px solid ${theme.border}`, borderRadius: '16px', padding: '20px', display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px', cursor: 'pointer', transition: 'transform 0.2s, box-shadow 0.2s', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }
};

export default function App() {
  const urlParams = new URLSearchParams(window.location.search);
  const [currentTab, setCurrentTab] = useState(urlParams.get('admin') === 'true' ? 'admin' : 'welcome');
  const [activeCategory, setActiveCategory] = useState(null); 
  const [services, setServices] = useState([]);
  const [expandedService, setExpandedService] = useState(null);
  const [showingImage, setShowingImage] = useState(null);
  const [selectedService, setSelectedService] = useState(null);
  
  const upcomingDays = getNext7Days();
  const [bookingStep, setBookingStep] = useState('date');
  const [bookingDate, setBookingDate] = useState(upcomingDays[0].id);
  const [bookingTime, setBookingTime] = useState('');
  const [clientData, setClientData] = useState({ name: '', phone: '' });
  const [showSuccess, setShowSuccess] = useState(false);
  const [formError, setFormError] = useState('');

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(urlParams.get('admin') === 'true' ? true : false);
  const [loginData, setLoginData] = useState({ user: '', pass: '' });
  const [loginError, setLoginError] = useState('');
  const [sortAscending, setSortAscending] = useState(true);
  const [expandedAppt, setExpandedAppt] = useState(null); 
  
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }

    const q = query(collection(db, 'appointments'), orderBy('timestamp', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (isAdminLoggedIn && snapshot.docChanges().length === 1) {
        snapshot.docChanges().forEach((change) => {
          if (change.type === "added") {
            const newAppt = change.doc.data();
            const now = new Date().getTime();
            
            if (newAppt.timestamp >= now) {
              if ("Notification" in window && Notification.permission === "granted") {
                new Notification("¡Nueva Reserva en Vale Home Studio! 🎉", {
                  body: `${newAppt.clientName} ha agendado ${newAppt.serviceName} para el ${newAppt.dateStr} a las ${newAppt.time}.`,
                  icon: "/logo.jpg"
                });
              }
            }
          }
        });
      }

      const apptsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const now = new Date().getTime();
      setAppointments(apptsData.filter(appt => appt.timestamp >= now));
    });
    return () => unsubscribe();
  }, [isAdminLoggedIn]);

  useEffect(() => {
    setServices([
      { id: 1, category: 'Pestañas', name: 'Extensiones Clásicas', description: 'Técnica 1 a 1 para un look natural y elegante.', price: 20000, duration_minutes: 120, img: '/foto1.jpg' },
      { id: 2, category: 'Pestañas', name: 'Volumen Ruso', description: 'Abanicos de pestañas para mayor densidad y volumen.', price: 25000, duration_minutes: 150, img: '/foto2.jpg' },
      { id: 3, category: 'Pestañas', name: 'Lifting de Pestañas', description: 'Curvamos tus pestañas desde la raíz. Incluye tinte.', price: 18000, duration_minutes: 60, img: '/foto3.jpg' },
      { id: 4, category: 'Uñas', name: 'Esmaltado Permanente', description: 'Esmaltado en gel que dura hasta 3 semanas. Incluye 2 diseños.', price: 12000, duration_minutes: 60, img: '/foto4.jpg' },
      { id: 5, category: 'Uñas', name: 'Uñas Acrílicas', description: 'Alargamiento resistente con acabado natural o diseño.', price: 22000, duration_minutes: 120, img: '/foto5.jpg' },
      { id: 7, category: 'Promociones', name: 'Lifting + Permanente', description: 'Lifting de pestañas y esmaltado permanente en manos.', price: 25000, duration_minutes: 120, img: '/foto6.jpg' }
    ]);
  }, []);

  const toggleService = (id) => {
    setExpandedService(expandedService === id ? null : id);
    setShowingImage(null);
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    if (!bookingTime) {
      setFormError('Por favor, selecciona una hora disponible.');
      return;
    }
    
    const isTaken = appointments.some(a => a.dateId === bookingDate && a.time === bookingTime);
    if (isTaken) {
      setFormError('Lo sentimos, esta hora acaba de ser reservada. Elige otra.');
      return;
    }
    
    const dateObjSelected = upcomingDays.find(d => d.id === bookingDate);
    const [year, month, day] = bookingDate.split('-').map(Number);
    const [hours, minutes] = bookingTime.split(':').map(Number);
    const newTimestamp = new Date(year, month - 1, day, hours, minutes).getTime();

    const newAppointment = {
      clientName: clientData.name.trim(),
      phone: clientData.phone.trim(),
      serviceName: selectedService.name,
      dateId: bookingDate,
      dateStr: dateObjSelected.fullDate,
      time: bookingTime,
      timestamp: newTimestamp
    };

    try {
      await addDoc(collection(db, 'appointments'), newAppointment);

      const templateParams = {
        client_name: clientData.name.trim(),
        client_phone: clientData.phone.trim(),
        service_name: selectedService.name,
        date_str: dateObjSelected.fullDate,
        time: bookingTime
      };

      emailjs.send('service_tbshmcw', 'template_718oq3d', templateParams, 'fci0b8Fvn9w0kxPdv')
        .then(() => console.log('Correo enviado OK'))
        .catch(err => console.error('Error EmailJS:', err));

      setShowSuccess(true);
      setFormError('');
    } catch (error) {
      console.error("Error al guardar en Firebase:", error);
      setFormError("Hubo un problema al conectar con el servidor en la nube.");
    }
  };

  const resetBooking = () => {
    setShowSuccess(false);
    setSelectedService(null);
    setCurrentTab('home');
    setBookingTime('');
    setBookingStep('date');
    setClientData({ name: '', phone: '' });
  };

  const handleDeleteAppointment = async (id, clientName) => {
    if (window.confirm(`¿Segura que deseas eliminar la reserva de ${clientName}?`)) {
      try {
        await deleteDoc(doc(db, 'appointments', id));
      } catch (error) {
        console.error("Error eliminando cita:", error);
      }
    }
  };

  const handleAdminLogin = (e) => {
    e.preventDefault();
    if (loginData.user.toLowerCase() === 'vale' && loginData.pass === '1234') { 
      setIsAdminLoggedIn(true); 
      setLoginError(''); 
      setLoginData({ user: '', pass: '' });
      if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
      }
    } else {
      setLoginError('Usuario o contraseña incorrecta');
    }
  };

  const sortedAppointments = [...appointments].sort((a, b) => {
    const timeA = typeof a.timestamp === 'number' ? a.timestamp : 0;
    const timeB = typeof b.timestamp === 'number' ? b.timestamp : 0;
    return sortAscending ? timeA - timeB : timeB - timeA;
  });

  const renderWelcome = () => (
    <div style={styles.welcomeScreen} className="fade-in">
      <img 
        src="/logo.jpg" 
        alt="Vale Home Studio" 
        style={{ width: '220px', height: 'auto', marginBottom: '30px', borderRadius: '50%', border: '4px solid #B8867B', boxShadow: '0 0 25px rgba(184, 134, 123, 0.25)' }} 
      />
      <button className="btn-main" onClick={() => setTimeout(() => setCurrentTab('home'), 200)}>Reservar Hora</button>
    </div>
  );

  const renderHome = () => {
    if (!activeCategory) {
      return (
        <div className="smooth-enter">
          <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.4rem', color: theme.textDark, marginBottom: '25px', textAlign: 'center' }}>
            ¿Qué servicio buscas hoy?
          </h2>
          
          <div style={styles.categoryCard} className="category-hover" onClick={() => setActiveCategory('Pestañas')}>
            <div style={{ backgroundColor: '#FDF7F8', padding: '15px', borderRadius: '50%' }}><Sparkles size={28} color={theme.primaryDark} /></div>
            <div style={{ flex: 1 }}>
              <h3 style={{ margin: '0 0 5px 0', fontSize: '1.15rem', color: theme.textDark }}>Pestañas</h3>
              <p style={{ margin: 0, fontSize: '0.85rem', color: theme.textLight }}>Extensiones, lifting y más</p>
            </div>
            <ChevronRight size={20} color={theme.textLight} />
          </div>

          <div style={styles.categoryCard} className="category-hover" onClick={() => setActiveCategory('Uñas')}>
            <div style={{ backgroundColor: '#FDF7F8', padding: '15px', borderRadius: '50%' }}><Palette size={28} color={theme.primaryDark} /></div>
            <div style={{ flex: 1 }}>
              <h3 style={{ margin: '0 0 5px 0', fontSize: '1.15rem', color: theme.textDark }}>Uñas</h3>
              <p style={{ margin: 0, fontSize: '0.85rem', color: theme.textLight }}>Acrílicas, esmaltado y diseños</p>
            </div>
            <ChevronRight size={20} color={theme.textLight} />
          </div>

          <div style={styles.categoryCard} className="category-hover" onClick={() => setActiveCategory('Promociones')}>
            <div style={{ backgroundColor: '#FDF7F8', padding: '15px', borderRadius: '50%' }}><Star size={28} color={theme.primaryDark} /></div>
            <div style={{ flex: 1 }}>
              <h3 style={{ margin: '0 0 5px 0', fontSize: '1.15rem', color: theme.textDark }}>Promociones</h3>
              <p style={{ margin: 0, fontSize: '0.85rem', color: theme.textLight }}>Combos y descuentos especiales</p>
            </div>
            <ChevronRight size={20} color={theme.textLight} />
          </div>
        </div>
      );
    }

    const filteredServices = services.filter(s => s.category === activeCategory);

    return (
      <div className="smooth-enter">
        <button style={{ background: 'none', border: 'none', color: theme.textLight, padding: 0, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', fontWeight: '500' }} onClick={() => setActiveCategory(null)}>
          <ChevronRight size={18} style={{ transform: 'rotate(180deg)' }} /> Volver a categorías
        </button>

        <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.3rem', color: theme.textDark, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          {activeCategory === 'Pestañas' && <Sparkles size={18} color={theme.secondary} />}
          {activeCategory === 'Uñas' && <Palette size={18} color={theme.secondary} />}
          {activeCategory === 'Promociones' && <Star size={18} color={theme.secondary} />}
          Catálogo de {activeCategory}
        </h2>
        
        {filteredServices.map(service => {
          const isExpanded = expandedService === service.id;
          const isShowingImage = showingImage === service.id;
          
          return (
            <div key={service.id} style={{ ...styles.accordionCard, margin: isExpanded ? '18px -8px' : '0 0 10px 0', boxShadow: isExpanded ? '0 10px 25px rgba(186, 155, 158, 0.15)' : '0 2px 8px rgba(0,0,0,0.03)', borderColor: isExpanded ? '#E8D9DB' : theme.border, borderWidth: '1px', borderStyle: 'solid', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}>
              <div style={{ padding: isExpanded ? '18px 20px' : '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleService(service.id)}>
                <h3 style={styles.accordionTitle}>{service.name}</h3>
                <ChevronDown size={20} color={isExpanded ? theme.primaryDark : theme.textLight} style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s ease' }} />
              </div>
              
              {isExpanded && (
                <div style={{ padding: '0 20px 20px 20px', borderTop: `1px solid ${theme.border}`, backgroundColor: '#FCFBFA', textAlign: 'left' }} className="expand-down">
                  
                  <button 
                    onClick={() => setShowingImage(isShowingImage ? null : service.id)}
                    style={{ background: 'none', border: `1px solid ${theme.primary}`, color: theme.primaryDark, padding: '6px 12px', borderRadius: '20px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px', margin: '15px 0 10px 0', cursor: 'pointer', fontWeight: '500' }}
                  >
                    <ImageIcon size={14} /> {isShowingImage ? 'Ocultar foto' : 'Ver foto referencial'}
                  </button>

                  {isShowingImage && (
                    <div className="expand-down" style={{ marginBottom: '15px', borderRadius: '8px', overflow: 'hidden', border: `1px solid ${theme.border}`, backgroundColor: '#EEE', minHeight: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <img src={service.img} alt={`Sube una foto llamada ${service.img} a la carpeta public`} style={{ width: '100%', display: 'block', objectFit: 'cover' }} />
                    </div>
                  )}

                  <p style={{ margin: '10px 0 25px 0', fontSize: '0.9rem', color: theme.textLight, lineHeight: '1.6' }}>{service.description}</p>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontSize: '1.3rem', fontWeight: '600', color: theme.primaryDark, marginBottom: '4px' }}>${service.price.toLocaleString('es-CL')}</div>
                      <div style={{ fontSize: '0.8rem', color: theme.textLight, display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={12} /> {service.duration_minutes} min</div>
                    </div>
                    <button className="btn-secondary" onClick={(e) => { e.stopPropagation(); setSelectedService(service); setCurrentTab('book'); }}>
                      Agendar <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderBookingForm = () => {
    if (showSuccess) {
      const handleDownloadPDF = () => {
        const doc = new jsPDF();
        const dateObjSelected = upcomingDays.find(d => d.id === bookingDate);
        
        doc.setGState(new doc.GState({opacity: 0.1})); 
        doc.addImage('/logo.jpg', 'JPEG', 45, 80, 120, 120); 
        doc.setGState(new doc.GState({opacity: 1.0})); 

        doc.setFont("helvetica", "bold");
        doc.setFontSize(22);
        doc.setTextColor(163, 132, 135); 
        doc.text("Vale Home Studio", 105, 20, null, null, "center");
  
        doc.setFontSize(16);
        doc.setTextColor(58, 54, 53); 
        doc.text("Comprobante", 105, 32, null, null, "center");
  
        doc.setFont("helvetica", "normal");
        doc.setFontSize(12);
        
        doc.text(`Dirección: direccion 1234`, 20, 50);
        doc.text(`----------------------------------------------------------------------------------`, 20, 60);
        
        doc.setFont("helvetica", "bold");
        doc.text(`Detalles de la Cita:`, 20, 75);
        
        doc.setFont("helvetica", "normal");
        doc.text(`Cliente: ${clientData.name}`, 20, 85);
        doc.text(`Teléfono: ${clientData.phone}`, 20, 95);
        doc.text(`Servicio: ${selectedService.name}`, 20, 105);
        doc.text(`Fecha: ${dateObjSelected?.fullDate}`, 20, 115);
        doc.text(`Hora: ${bookingTime}`, 20, 125);
        
        doc.text(`----------------------------------------------------------------------------------`, 20, 140);
        
        doc.setFont("helvetica", "italic");
        doc.text(`¡Gracias por tu preferencia, te esperamos!`, 105, 155, null, null, "center");
  
        doc.save(`Comprobante_${clientData.name.replace(/\s+/g, '_')}.pdf`);
      };

      return (
        <div style={{...styles.accordionCard, textAlign: 'center', padding: '40px 20px', border: `1px solid ${theme.border}`}} className="fade-in">
          <div style={{ backgroundColor: theme.bg, padding: '20px', borderRadius: '50%', marginBottom: '15px', display: 'inline-block' }}>
            <CheckCircle2 size={40} color={theme.primary} />
          </div>
          <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.6rem', color: theme.textDark, margin: '0 0 10px 0'}}>¡Hora agendada!</h2>
          <p style={{ color: theme.textLight, lineHeight: '1.5', margin: '0 0 25px 0' }}>Tu hora ha sido registrada exitosamente en nuestro sistema.</p>
          
          <button onClick={handleDownloadPDF} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', backgroundColor: theme.primaryDark, color: 'white', border: 'none', padding: '16px', borderRadius: '12px', fontSize: '1.05rem', fontWeight: '600', marginBottom: '15px', width: '100%', cursor: 'pointer', boxShadow: '0 4px 15px rgba(163, 132, 135, 0.3)' }}>
            <Download size={20} /> Descargar Comprobante
          </button>

          <button className="btn-secondary" style={{ width: '100%', padding: '12px', justifyContent: 'center', backgroundColor: theme.bg, color: theme.textDark, border: `1px solid ${theme.border}` }} onClick={resetBooking}>Volver al inicio</button>
        </div>
      );
    }

    return (
      <div className="smooth-enter">
        <button style={{ background: 'none', border: 'none', color: theme.textLight, padding: 0, marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }} onClick={() => setCurrentTab('home')}><ChevronRight size={16} style={{ transform: 'rotate(180deg)' }} /> Volver al catálogo</button>
        
        <div style={{...styles.accordionCard, padding: '20px', border: `1px solid ${theme.border}`, textAlign: 'left'}}>
          <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.3rem', margin: '0 0 5px 0', color: theme.textDark }}>Tu Cita</h2>
          <p style={{ color: theme.primary, fontWeight: '500', margin: '0 0 20px 0', fontSize: '0.9rem' }}>{selectedService?.name}</p>
          
          <form style={{ width: '100%' }} onSubmit={handleBookingSubmit}>
            
            <div style={{ marginBottom: '15px', border: `1px solid ${theme.border}`, borderRadius: '10px', overflow: 'hidden', backgroundColor: theme.bg }}>
              <div style={{ padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => setBookingStep(bookingStep === 'date' ? '' : 'date')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', fontWeight: '500' }}>
                  <Calendar size={16} color={theme.primaryDark}/> 
                  <span>Fecha: <strong>{upcomingDays.find(d => d.id === bookingDate)?.fullDate}</strong></span>
                </div>
                <ChevronDown size={18} color={theme.textLight} style={{ transform: bookingStep === 'date' ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s' }} />
              </div>

              {bookingStep === 'date' && (
                <div style={{ padding: '15px', borderTop: `1px solid ${theme.border}`, backgroundColor: theme.cardBg }} className="expand-down">
                  <label style={{ fontSize: '0.8rem', color: theme.textLight, display: 'block', marginBottom: '10px' }}>Elige día (Máx. 1 semana):</label>
                  <div style={styles.dateScroll} className="hide-scrollbar">
                    {upcomingDays.map((day) => {
                      const isSelected = bookingDate === day.id;
                      return (
                        <div 
                          key={day.id} 
                          style={{
                            minWidth: '70px', padding: '14px 10px', borderRadius: '14px', textAlign: 'center', cursor: 'pointer',
                            border: `1px solid ${isSelected ? theme.primaryDark : theme.border}`,
                            backgroundColor: isSelected ? theme.primary : theme.cardBg,
                            color: isSelected ? '#fff' : theme.textDark,
                            transition: 'all 0.25s ease', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
                            boxShadow: isSelected ? '0 4px 12px rgba(186, 155, 158, 0.3)' : 'none'
                          }} 
                          onClick={() => { setBookingDate(day.id); setBookingTime(''); setBookingStep('time'); }}
                        >
                          <span style={{ fontSize: '0.7rem', fontWeight: '600', opacity: 0.8 }}>{day.displayWeek}</span>
                          <span style={{ fontSize: '1.25rem', fontWeight: '700' }}>{day.displayDay}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            <div style={{ marginBottom: '20px', border: `1px solid ${theme.border}`, borderRadius: '10px', overflow: 'hidden', backgroundColor: theme.bg }}>
              <div style={{ padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => setBookingStep(bookingStep === 'time' ? '' : 'time')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', fontWeight: '500' }}>
                  <Clock size={16} color={theme.primaryDark}/> 
                  <span>Hora: <strong>{bookingTime || 'Seleccionar'}</strong></span>
                </div>
                <ChevronDown size={18} color={theme.textLight} style={{ transform: bookingStep === 'time' ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s' }} />
              </div>

              {bookingStep === 'time' && (
                <div style={{ padding: '15px', borderTop: `1px solid ${theme.border}`, backgroundColor: theme.cardBg }} className="expand-down">
                  <label style={{ fontSize: '0.8rem', color: theme.textLight, display: 'block', marginBottom: '10px' }}>Horas disponibles:</label>
                  <div style={styles.timeGrid}>
                    {availableTimes.map((time) => {
                      const isTaken = appointments.some(a => a.dateId === bookingDate && a.time === time);
                      const isSelected = bookingTime === time;

                      return (
                        <div 
                          key={time} 
                          className={isTaken ? 'time-pill-taken' : ''}
                          style={{
                            padding: '10px 5px', borderRadius: '8px', textAlign: 'center',
                            cursor: isTaken ? 'not-allowed' : 'pointer',
                            border: `1px solid ${isSelected ? theme.primaryDark : theme.border}`,
                            backgroundColor: isTaken ? '#F1EFEF' : (isSelected ? theme.primary : theme.bg),
                            color: isTaken ? '#B0A8A5' : (isSelected ? '#fff' : theme.textDark),
                            fontSize: '0.9rem', fontWeight: '500', position: 'relative', overflow: 'hidden',
                            transition: 'all 0.2s'
                          }} 
                          onClick={() => {
                            if (!isTaken) {
                              setBookingTime(time);
                              setBookingStep('');
                              setFormError('');
                            }
                          }}
                        >
                          {time}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {formError && <p style={{ color: theme.error, fontSize: '0.8rem', marginTop: '-10px', marginBottom: '15px' }}>{formError}</p>}
            
            <div style={{ marginBottom: '15px', borderTop: `1px solid ${theme.border}`, paddingTop: '15px' }}>
              <label className="form-label"><User size={15}/> Tu Nombre</label>
              <input type="text" placeholder="Ej: Camila Rojas" className="form-input" required value={clientData.name} onChange={e => setClientData({...clientData, name: e.target.value})} />
            </div>
            
            <div style={{ marginBottom: '25px' }}>
              <label className="form-label"><Phone size={15}/> Teléfono/WhatsApp</label>
              <input type="tel" placeholder="+56 9..." className="form-input" required value={clientData.phone} onChange={e => setClientData({...clientData, phone: e.target.value})} />
            </div>
            
            <button type="submit" className="btn-main" style={{ width: '100%', padding: '14px', borderRadius: '12px', animation: 'none' }}>
              Confirmar Reserva
            </button>
          </form>
        </div>
      </div>
    );
  };

  const renderAdminLogin = () => (
    <div className="fade-in">
      <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.3rem', color: theme.textDark, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Lock size={18} color={theme.secondary} /> Acceso Exclusivo
      </h2>
      <div style={{...styles.accordionCard, padding: '25px 20px', border: `1px solid ${theme.border}`, textAlign: 'left'}}>
        <p style={{ color: theme.textLight, fontSize: '0.9rem', margin: '0 0 20px 0', lineHeight: '1.5' }}>Inicia sesión para gestionar las horas agendadas.</p>
        <form style={{ width: '100%' }} onSubmit={handleAdminLogin}>
          <div style={{ marginBottom: '15px' }}>
            <label className="form-label">Usuario</label>
            <input type="text" className="form-input" placeholder="Nombre de usuario" required value={loginData.user} onChange={e => setLoginData({...loginData, user: e.target.value})} />
          </div>
          <div style={{ marginBottom: '20px' }}>
            <label className="form-label">Contraseña</label>
            <input type="password" className="form-input" placeholder="••••••••" required value={loginData.pass} onChange={e => setLoginData({...loginData, pass: e.target.value})} />
          </div>
          {loginError && <div style={{ color: theme.error, fontSize: '0.85rem', marginBottom: '15px', fontWeight: '500' }}>{loginError}</div>}
          <button type="submit" className="btn-main" style={{ width: '100%', padding: '14px', borderRadius: '12px', animation: 'none' }}>Iniciar Sesión</button>
        </form>
      </div>
    </div>
  );

  const renderAdminDashboard = () => (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h2 style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.3rem', color: theme.textDark, margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <LayoutList size={18} color={theme.secondary} /> Panel Vale
          </h2>
          <button 
            onClick={() => setSortAscending(!sortAscending)}
            title={sortAscending ? "Orden: Próxima a Lejana" : "Orden: Lejana a Próxima"}
            style={{ background: theme.cardBg, border: `1px solid ${theme.border}`, borderRadius: '8px', padding: '6px 8px', cursor: 'pointer', display: 'flex', alignItems: 'center', color: theme.primaryDark, transition: 'transform 0.2s ease' }}
            className="sort-btn"
          >
            <ArrowUpDown size={16} />
          </button>
        </div>

        <button onClick={() => setIsAdminLoggedIn(false)} style={{ background: 'none', border: 'none', color: theme.textLight, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.85rem' }}>
          Salir <LogOut size={14} />
        </button>
      </div>
      
      <div className="list-animation">
        {sortedAppointments.length === 0 ? (
          <p style={{ textAlign: 'center', color: theme.textLight, padding: '20px', backgroundColor: theme.cardBg, borderRadius: '12px' }}>Aún no hay reservas. ¡Todo limpio!</p>
        ) : (
          sortedAppointments.map((appt) => {
            const isExpanded = expandedAppt === appt.id;
            
            const adminWhatsAppMessage = `Hola ${appt.clientName}! ✨\n\nTe escribimos de *Vale Home Studio* para confirmar tu cita agendada con nosotros.\n\n📅 Fecha: ${appt.dateStr}\n⏰ Hora: ${appt.time}\n💅 Servicio: ${appt.serviceName}\n\n¡Por favor confírmanos tu asistencia!\nQue tengas un lindo día 🌸`;
            const adminWhatsAppLink = `https://wa.me/${appt.phone.replace(/\D/g,'')}?text=${encodeURIComponent(adminWhatsAppMessage)}`;
            
            return (
              <div key={appt.id} style={{...styles.accordionCard, marginBottom: '15px', borderLeft: `4px solid ${theme.primary}`}}>
                <div 
                  style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                  onClick={() => setExpandedAppt(isExpanded ? null : appt.id)}
                >
                  <div style={{ textAlign: 'left' }}>
                    <strong style={{ color: theme.textDark, fontSize: '1.1rem', display: 'block', marginBottom: '2px' }}>{appt.clientName}</strong>
                    <span style={{ color: theme.primaryDark, fontSize: '0.9rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12}/> {appt.time}
                    </span>
                  </div>
                  <ChevronDown size={20} color={theme.textLight} style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.3s ease' }} />
                </div>

                {isExpanded && (
                  <div style={{ padding: '0 20px 20px 20px', backgroundColor: '#FCFBFA', borderTop: `1px solid ${theme.border}`, textAlign: 'left' }} className="expand-down">
                    
                    <p style={{ margin: '15px 0 5px 0', color: theme.textDark, fontSize: '0.95rem', fontWeight: '500' }}>{appt.serviceName}</p>
                    <p style={{ margin: '0 0 20px 0', fontSize: '0.85rem', color: theme.textLight, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={14}/> {appt.dateStr}
                    </p>
                    
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                      <a 
                        href={adminWhatsAppLink} 
                        target="_blank" 
                        rel="noreferrer" 
                        style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px', backgroundColor: theme.whatsapp, color: 'white', padding: '10px', borderRadius: '8px', textDecoration: 'none', fontSize: '0.9rem', fontWeight: '500' }}
                      >
                        <MessageCircle size={16} /> Contactar
                      </a>
                      
                      <button 
                        onClick={() => handleDeleteAppointment(appt.id, appt.clientName)}
                        style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '10px', background: 'none', border: `1px solid ${theme.error}`, color: theme.error, borderRadius: '8px', cursor: 'pointer', transition: 'background-color 0.2s' }}
                        className="delete-btn"
                        title="Eliminar reserva"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600&family=Playfair+Display:ital,wght@0,500;0,600;1,400&display=swap');
        
        body { margin: 0; background-color: #EAE6E4; -webkit-tap-highlight-color: transparent; }
        
        .fade-in { animation: fadeIn 0.4s ease; }
        .smooth-enter { animation: softFadeSlide 0.4s cubic-bezier(0.2, 0.8, 0.2, 1); }
        .expand-down { animation: expandDown 0.3s cubic-bezier(0.4, 0, 0.2, 1) forwards; transform-origin: top; }
        .list-animation { animation: fadeIn 0.3s ease; }
        
        @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes softFadeSlide { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideDown { from { transform: translateY(-100%); } to { transform: translateY(0); } }
        @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        @keyframes expandDown { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulseGlow { 0% { box-shadow: 0 0 0 0 rgba(186, 155, 158, 0.4); } 70% { box-shadow: 0 0 0 15px rgba(186, 155, 158, 0); } 100% { box-shadow: 0 0 0 0 rgba(186, 155, 158, 0); } }
        
        .sort-btn:active { transform: scale(0.9); }
        .delete-btn:hover { background-color: #FDF2F2; }
        .category-hover:active { transform: scale(0.98); box-shadow: none !important; }

        .time-pill-taken { position: relative; text-decoration: line-through; opacity: 0.6; }
        .time-pill-taken::after {
          content: ''; position: absolute; top: 0; left: 0; width: 100%; height: 100%;
          background: linear-gradient(to top right, transparent calc(50% - 1px), #D9534F calc(50% - 1px), #D9534F calc(50% + 1px), transparent calc(50% + 1px));
          pointer-events: none;
        }

        .btn-main { background-color: ${theme.primary}; color: white; border: none; padding: 16px 45px; border-radius: 30px; font-family: 'Montserrat', sans-serif; font-size: 1.05rem; font-weight: 500; letter-spacing: 0.5px; cursor: pointer; transition: all 0.2s ease; animation: pulseGlow 2.5s infinite; }
        .btn-main:active { transform: scale(0.92); background-color: ${theme.primaryDark}; animation: none; }
        
        .btn-secondary { background-color: ${theme.textDark}; color: white; border: none; padding: 10px 20px; border-radius: 20px; font-family: 'Montserrat', sans-serif; font-size: 0.85rem; font-weight: 500; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: transform 0.1s ease; }
        .btn-secondary:active { transform: scale(0.95); }
        
        .form-label { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; font-size: 0.9rem; font-weight: 500; color: ${theme.textDark}; }
        .form-input { width: 100%; padding: 12px 14px; border-radius: 10px; border: 1px solid ${theme.border}; background-color: ${theme.bg}; color: ${theme.textDark}; font-family: inherit; font-size: 0.95rem; box-sizing: border-box; outline: none; transition: border-color 0.3s; }
        .form-input:focus { border-color: ${theme.primary}; }
        
        .nav-item { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 0.75rem; cursor: pointer; transition: all 0.2s; }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      <div style={styles.container}>
        {currentTab === 'welcome' ? (
          renderWelcome()
        ) : (
          <>
            <header style={styles.header}>
              <img 
                src="/logo.jpg" 
                alt="Vale Home Studio" 
                style={{ height: '70px', width: 'auto', borderRadius: '50%', border: '2px solid #B8867B' }} 
              />
            </header>

            <main style={styles.content}>
              {currentTab === 'home' && renderHome()}
              {currentTab === 'book' && renderBookingForm()}
              {currentTab === 'admin' && (isAdminLoggedIn ? renderAdminDashboard() : renderAdminLogin())}
            </main>

            <nav style={styles.navBar}>
              <div className="nav-item" style={{ color: currentTab === 'home' || currentTab === 'book' ? theme.primaryDark : theme.textLight, fontWeight: currentTab === 'home' ? '600' : '400' }} onClick={() => {setCurrentTab('home'); setActiveCategory(null); setShowSuccess(false);}}>
                <Home size={20} /><span>Inicio</span>
              </div>
              <div className="nav-item" style={{ color: currentTab === 'admin' ? theme.primaryDark : theme.textLight, fontWeight: currentTab === 'admin' ? '600' : '400' }} onClick={() => setCurrentTab('admin')}>
                <Lock size={20} /><span>Admin</span>
              </div>
            </nav>
          </>
        )}
      </div>
    </>
  );
}