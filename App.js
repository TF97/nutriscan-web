import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Modal,
  Platform,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

// Reemplazá por la URL real de tu backend en Render
const API_URL = 'https://nutriscan-backend-pl84.onrender.com';

const storage = {
  getItem: (key) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      return window.localStorage.getItem(key);
    }
    return null;
  },
  setItem: (key, value) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
    }
  },
  removeItem: (key) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
    }
  },
};

// Catálogo base del Top 3 por categoría (se puede combinar con datos del backend)
const TOP_SALUDABLES_POR_CATEGORIA = {
  'Lácteos y Bebidas': [
    { puesto: 1, nombre: 'Yogur Natural Descremado sin Azúcar', puntaje: 94, detalle: 'Alto en proteínas, 0% azúcares agregados y bajo en sodio.' },
    { puesto: 2, nombre: 'Leche Parcialmente Descremada Fortificada', puntaje: 89, detalle: 'Buen aporte de calcio y proteínas sin exceso de grasas saturadas.' },
    { puesto: 3, nombre: 'Bebida de Almendras Sin Azúcar Agregada', puntaje: 85, detalle: 'Baja en calorías y libre de azúcares libres.' },
  ],
  'Cereales y Panificados': [
    { puesto: 1, nombre: 'Avena Arrollada Tradicional 100% Integral', puntaje: 96, detalle: 'Rica en fibra soluble (betaglucanos) y sin sodio agregado.' },
    { puesto: 2, nombre: 'Pan Integral de Masa Madre con Semillas', puntaje: 86, detalle: 'Alto contenido de fibra y bajo índice glucémico.' },
    { puesto: 3, nombre: 'Tostadas de Arroz Integral Sin Sal', puntaje: 82, detalle: 'Muy bajas en grasas saturadas y sodio.' },
  ],
  'Snacks y Frutos Secos': [
    { puesto: 1, nombre: 'Mix de Nueces, Almendras y Avellanas Naturales', puntaje: 93, detalle: 'Grasas saludables, fibra y proteínas sin sal ni frituras.' },
    { puesto: 2, nombre: 'Garbanzos Crocantes Horneados con Especias', puntaje: 87, detalle: 'Excelente fuente de proteína vegetal y fibra.' },
    { puesto: 3, nombre: 'Barrita de Cereales Integrales y Semillas (Sin Jarabe)', puntaje: 80, detalle: 'Endulzada naturalmente y moderada en calorías.' },
  ],
  'Conservas y Almacén': [
    { puesto: 1, nombre: 'Lentejas o Porotos al Natural (Bajos en Sodio)', puntaje: 92, detalle: 'Alta densidad nutricional, fibra y hierro.' },
    { puesto: 2, nombre: 'Atún al Natural en Agua', puntaje: 88, detalle: 'Proteína magra de alto valor biológico y Omega-3.' },
    { puesto: 3, nombre: 'Puré de Tomate Natural Sin Sal Agregada', puntaje: 84, detalle: 'Sin conservantes ni azúcares ocultos.' },
  ],
};

function NutriScanLogo({ size = 'normal' }) {
  const isSmall = size === 'small';
  return (
    <View style={[styles.logoBadge, isSmall && styles.logoBadgeSmall]}>
      <View style={[styles.logoFrame, isSmall && styles.logoFrameSmall]}>
        <View style={[styles.logoLeaf, isSmall && styles.logoLeafSmall]}>
          <View style={styles.logoLeafVein} />
        </View>
      </View>
    </View>
  );
}

export default function App() {
  // Sesión
  const [token, setToken] = useState(null);
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [emailUsuario, setEmailUsuario] = useState('');

  // Modo Auth: 'login' | 'register'
  const [modoAuth, setModoAuth] = useState('login');

  // Campos Login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Campos Registro
  const [regNombre, setRegNombre] = useState('');
  const [regApellido, setRegApellido] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  const [cargandoAuth, setCargandoAuth] = useState(false);
  const [mensajeError, setMensajeError] = useState('');
  const [mensajeExito, setMensajeExito] = useState('');

  // Escaneo
  const [imagenUri, setImagenUri] = useState(null);
  const [cargandoEscaneo, setCargandoEscaneo] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [errorEscaneo, setErrorEscaneo] = useState('');

  // Modal Historial
  const [modalHistorial, setModalHistorial] = useState(false);
  const [historial, setHistorial] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);

  // Modal Top 3 Saludables
  const [modalTop3, setModalTop3] = useState(false);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('Lácteos y Bebidas');

  useEffect(() => {
    const savedToken = storage.getItem('nutriscan_token');
    const savedName = storage.getItem('nutriscan_name');
    const savedEmail = storage.getItem('nutriscan_email');
    if (savedToken && savedName) {
      setToken(savedToken);
      setNombreUsuario(savedName);
      setEmailUsuario(savedEmail || '');
    }
  }, []);

  const limpiarMensajes = () => {
    setMensajeError('');
    setMensajeExito('');
  };

  // Validación de contraseña segura
  const validarPassword = (pass) => {
    return {
      longitud: pass.length >= 8,
      mayuscula: /[A-Z]/.test(pass),
      numero: /[0-9]/.test(pass),
    };
  };

  const reglasPass = validarPassword(regPassword);
  const passwordValida = reglasPass.longitud && reglasPass.mayuscula && reglasPass.numero;

  const validarEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  // --- ENVIAR LOGIN ---
  const manejarLogin = async () => {
    limpiarMensajes();
    const mailClean = loginEmail.trim().toLowerCase();
    const passClean = loginPassword.trim();

    if (!mailClean || !passClean) {
      setMensajeError('Ingresá tu mail y contraseña.');
      return;
    }

    function PasswordInput({ label, value, onChangeText, placeholder = 'Ingresá tu contraseña' }) {
  const [mostrar, setMostrar] = useState(false);

  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.passwordWrapper}>
        <TextInput
          style={styles.passwordInput}
          placeholder={placeholder}
          placeholderTextColor="#64748b"
          secureTextEntry={!mostrar}
          autoCapitalize="none"
          autoCorrect={false}
          value={value}
          onChangeText={onChangeText}
        />
        <TouchableOpacity
          style={styles.eyeButton}
          onPress={() => setMostrar((prev) => !prev)}
          accessibilityLabel={mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        >
          <Text style={styles.eyeIcon}>{mostrar ? '🙈' : '👁️'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

    setCargandoAuth(true);
    try {
      const response = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usuario: mailClean,
          email: mailClean,
          password: passClean,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMensajeError(data.mensaje || 'Mail o contraseña incorrectos.');
        return;
      }

      const nombreFinal = data.nombre || data.usuario || mailClean.split('@')[0];
      setToken(data.token);
      setNombreUsuario(nombreFinal);
      setEmailUsuario(mailClean);

      storage.setItem('nutriscan_token', data.token);
      storage.setItem('nutriscan_name', nombreFinal);
      storage.setItem('nutriscan_email', mailClean);

      setLoginEmail('');
      setLoginPassword('');
    } catch (err) {
      setMensajeError('No se pudo conectar con el servidor. Intentá nuevamente.');
    } finally {
      setCargandoAuth(false);
    }
  };

  // --- ENVIAR REGISTRO ---
  const manejarRegistro = async () => {
    limpiarMensajes();
    const nombreClean = regNombre.trim();
    const apellidoClean = regApellido.trim();
    const mailClean = regEmail.trim().toLowerCase();
    const passClean = regPassword.trim();

    if (!nombreClean || !apellidoClean || !mailClean || !passClean) {
      setMensajeError('Completá todos los campos obligatorios.');
      return;
    }

    if (!validarEmail(mailClean)) {
      setMensajeError('Ingresá un correo electrónico válido (ej: nombre@gmail.com).');
      return;
    }

    if (!passwordValida) {
      setMensajeError(
        'La contraseña debe tener al menos 8 caracteres, una letra mayúscula y un número.'
      );
      return;
    }

    function PasswordInput({ label, value, onChangeText, placeholder = 'Ingresá tu contraseña' }) {
  const [mostrar, setMostrar] = useState(false);

  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.passwordWrapper}>
        <TextInput
          style={styles.passwordInput}
          placeholder={placeholder}
          placeholderTextColor="#64748b"
          secureTextEntry={!mostrar}
          autoCapitalize="none"
          autoCorrect={false}
          value={value}
          onChangeText={onChangeText}
        />
        <TouchableOpacity
          style={styles.eyeButton}
          onPress={() => setMostrar((prev) => !prev)}
          accessibilityLabel={mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        >
          <Text style={styles.eyeIcon}>{mostrar ? '🙈' : '👁️'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

    if (passClean !== regConfirmPassword.trim()) {
      setMensajeError('Las contraseñas no coinciden.');
      return;
    }

    setCargandoAuth(true);
    try {
      const response = await fetch(`${API_URL}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: nombreClean,
          apellido: apellidoClean,
          email: mailClean,
          usuario: mailClean,
          password: passClean,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMensajeError(data.mensaje || 'No se pudo completar el registro.');
        return;
      }

      if (data.token) {
        setToken(data.token);
        setNombreUsuario(nombreClean);
        setEmailUsuario(mailClean);
        storage.setItem('nutriscan_token', data.token);
        storage.setItem('nutriscan_name', nombreClean);
        storage.setItem('nutriscan_email', mailClean);
      } else {
        setMensajeExito(
          `¡Cuenta creada! Iniciá sesión usando tu mail (${mailClean}) como usuario.`
        );
        setLoginEmail(mailClean);
        setModoAuth('login');
      }

      setRegNombre('');
      setRegApellido('');
      setRegEmail('');
      setRegPassword('');
      setRegConfirmPassword('');
    } catch (err) {
      setMensajeError('Error de conexión con el servidor al registrarse.');
    } finally {
      setCargandoAuth(false);
    }
  };

  // --- CERRAR SESIÓN ---
  const manejarSalir = () => {
    storage.removeItem('nutriscan_token');
    storage.removeItem('nutriscan_name');
    storage.removeItem('nutriscan_email');
    setToken(null);
    setNombreUsuario('');
    setEmailUsuario('');
    setResultado(null);
    setImagenUri(null);
    setErrorEscaneo('');
    setHistorial([]);
  };

  // --- HISTORIAL DE CONSULTAS ---
  const abrirHistorial = async () => {
    setModalHistorial(true);
    setCargandoHistorial(true);
    try {
      const response = await fetch(`${API_URL}/api/historial`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.status === 401) {
        manejarSalir();
        return;
      }
      if (response.ok && Array.isArray(data.historial)) {
        setHistorial(data.historial);
      }
    } catch (err) {
      console.error('Error cargando historial:', err);
    } finally {
      setCargandoHistorial(false);
    }
  };

  // --- ESCANEAR PRODUCTO ---
  const seleccionarImagen = async (usarCamara) => {
    setErrorEscaneo('');
    try {
      let result;
      if (usarCamara) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setErrorEscaneo('Habilitá el permiso de cámara en tu navegador para escanear.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.7,
          base64: true,
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.7,
          base64: true,
        });
      }

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setImagenUri(asset.uri);
        await analizarProducto(asset);
      }
    } catch (err) {
      setErrorEscaneo('No se pudo abrir la cámara o galería. Probá subiendo una foto.');
    }
  };

  const analizarProducto = async (asset) => {
    setCargandoEscaneo(true);
    setResultado(null);
    setErrorEscaneo('');

    try {
      let base64Final = asset.base64;
      if (!base64Final || Platform.OS !== 'web') {
        const manipResult = await ImageManipulator.manipulateAsync(
          asset.uri,
          [{ resize: { width: 800 } }],
          { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG, base64: true }
        );
        base64Final = manipResult.base64;
      }

      const response = await fetch(`${API_URL}/api/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          imageBase64: base64Final,
          mimeType: 'image/jpeg',
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        manejarSalir();
        setMensajeError('Tu sesión expiró o se inició desde otro dispositivo.');
        return;
      }

      if (!response.ok) {
        if (data.error === 'NO_COMESTIBLE') {
          setErrorEscaneo(
            `🚫 Producto no permitido: ${
              data.mensaje || 'Solo se permite escanear alimentos y bebidas comestibles.'
            }`
          );
        } else {
          setErrorEscaneo(data.mensaje || 'No se pudo analizar el producto.');
        }
        return;
      }

      setResultado(data);
    } catch (err) {
      setErrorEscaneo('Error de conexión con el servidor.');
    } finally {
      setCargandoEscaneo(false);
    }
  };

  const obtenerColorCAA = (clasificacion = '') => {
    const texto = clasificacion.toLowerCase();
    if (texto.includes('poco saludable')) return '#ef4444';
    if (texto.includes('medianamente')) return '#f59e0b';
    if (texto.includes('moderado')) return '#eab308';
    if (texto.includes('saludable')) return '#10b981';
    return '#3b82f6';
  };

  // ==========================================================
  // PANTALLA DE LOGIN / REGISTRO
  // ==========================================================
  if (!token) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.authContainer}>
          <StatusBar style="light" />
          <ScrollView contentContainerStyle={styles.authScroll}>
            <View style={styles.authCard}>
              <NutriScanLogo />

              <Text style={styles.brandTitle}>NutriScan</Text>
              <Text style={styles.brandSubtitle}>
                {modoAuth === 'login'
                  ? 'Iniciá sesión para escanear productos'
                  : 'Completá tus datos para crear tu cuenta'}
              </Text>

              {modoAuth === 'login' ? (
                <>
                  <Text style={styles.label}>Mail (Nombre de usuario)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="tu.correo@ejemplo.com"
                    placeholderTextColor="#64748b"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={loginEmail}
                    onChangeText={setLoginEmail}
                  />

                  <Text style={styles.label}>Contraseña</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ingresá tu contraseña"
                    placeholderTextColor="#64748b"
                    secureTextEntry
                    value={loginPassword}
                    onChangeText={setLoginPassword}
                  />

                  {mensajeError ? <Text style={styles.errorText}>{mensajeError}</Text> : null}
                  {mensajeExito ? <Text style={styles.successText}>{mensajeExito}</Text> : null}

                  <TouchableOpacity
                    style={styles.submitButton}
                    onPress={manejarLogin}
                    disabled={cargandoAuth}
                  >
                    {cargandoAuth ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <Text style={styles.submitButtonText}>Iniciar sesión</Text>
                    )}
                  </TouchableOpacity>

                  <View style={styles.divider} />

                  <Text style={styles.registerPrompt}>¿Sos usuario nuevo?</Text>
                  <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => {
                      limpiarMensajes();
                      setModoAuth('register');
                    }}
                  >
                    <Text style={styles.secondaryButtonText}>Registrarse</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Text style={styles.label}>Nombre</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ej: María"
                    placeholderTextColor="#64748b"
                    value={regNombre}
                    onChangeText={setRegNombre}
                  />

                  <Text style={styles.label}>Apellido</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ej: González"
                    placeholderTextColor="#64748b"
                    value={regApellido}
                    onChangeText={setRegApellido}
                  />

                  <Text style={styles.label}>Mail</Text>
                  <View style={styles.emailNoticeBox}>
                    <Text style={styles.emailNoticeText}>
                      ℹ️ Importante: Tu <Text style={{ fontWeight: 'bold' }}>mail</Text> será tu{' '}
                      <Text style={{ fontWeight: 'bold' }}>nombre de usuario</Text> para ingresar a la app.
                    </Text>
                  </View>
                  <TextInput
                    style={styles.input}
                    placeholder="maria.gonzalez@ejemplo.com"
                    placeholderTextColor="#64748b"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={regEmail}
                    onChangeText={setRegEmail}
                  />

                  <Text style={styles.label}>Contraseña</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Creá una contraseña segura"
                    placeholderTextColor="#64748b"
                    secureTextEntry
                    value={regPassword}
                    onChangeText={setRegPassword}
                  />

                  {/* Indicadores de validación de contraseña */}
                  <View style={styles.validationBox}>
                  <PasswordInput
  label="Contraseña"
  value={regPassword}
  onChangeText={setRegPassword}
  placeholder="Creá una contraseña segura"
/>
                    <Text
                      style={[
                        styles.validationRule,
                        reglasPass.longitud ? styles.ruleOk : styles.rulePending,
                      ]}
                    >
                      {reglasPass.longitud ? '✓' : '•'} Mínimo 8 caracteres
                    </Text>
                    <Text
                      style={[
                        styles.validationRule,
                        reglasPass.mayuscula ? styles.ruleOk : styles.rulePending,
                      ]}
                    >
                      {reglasPass.mayuscula ? '✓' : '•'} Al menos una letra mayúscula (A-Z)
                    </Text>
                    <Text
                      style={[
                        styles.validationRule,
                        reglasPass.numero ? styles.ruleOk : styles.rulePending,
                      ]}
                    >
                      {reglasPass.numero ? '✓' : '•'} Al menos un número (0-9)
                    </Text>
                  </View>

                  <Text style={styles.label}>Confirmar contraseña</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Repetí tu contraseña"
                    placeholderTextColor="#64748b"
                    secureTextEntry
                    value={regConfirmPassword}
                    onChangeText={setRegConfirmPassword}
                  />

                  {mensajeError ? <Text style={styles.errorText}>{mensajeError}</Text> : null}

                  <TouchableOpacity
                    style={styles.submitButton}
                    onPress={manejarRegistro}
                    disabled={cargandoAuth}
                  >
                    {cargandoAuth ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <Text style={styles.submitButtonText}>Crear cuenta</Text>
                    )}
                  </TouchableOpacity>

                  <View style={styles.divider} />

                  <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={() => {
                      limpiarMensajes();
                      setModoAuth('login');
                    }}
                  >
                    <Text style={styles.secondaryButtonText}>Ya tengo cuenta · Iniciar sesión</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </ScrollView>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  // ==========================================================
  // PANTALLA PRINCIPAL (BIENVENIDA + ESCANEAR + HISTORIAL + TOP 3)
  // ==========================================================
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />

        {/* BARRA SUPERIOR */}
        <View style={styles.header}>
          <View style={styles.headerBrandRow}>
            <NutriScanLogo size="small" />
            <Text style={styles.headerTitle}>NutriScan</Text>
          </View>

          <TouchableOpacity style={styles.logoutButton} onPress={manejarSalir}>
            <Text style={styles.logoutButtonText}>Salir</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* CARTEL DE BIENVENIDA */}
          <View style={styles.welcomeBanner}>
            <Text style={styles.welcomeTitle}>¡Bienvenido/a, {nombreUsuario}! 👋</Text>
            <Text style={styles.welcomeSubtitle}>
              Usuario: {emailUsuario || nombreUsuario}
            </Text>
          </View>

          {/* TARJETA PRINCIPAL DE ESCANEO */}
          <View style={styles.scanCard}>
            <Text style={styles.scanTitle}>Escanear Producto</Text>
            <Text style={styles.scanHint}>
              Tomá una foto al alimento o bebida comestible para analizar su tabla nutricional.
            </Text>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.cameraBtn]}
                onPress={() => seleccionarImagen(true)}
                disabled={cargandoEscaneo}
              >
                <Text style={styles.actionBtnText}>📷 Escanear con Cámara</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionBtn, styles.galleryBtn]}
                onPress={() => seleccionarImagen(false)}
                disabled={cargandoEscaneo}
              >
                <Text style={styles.actionBtnText}>🖼️ Subir Foto</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ACCESOS DIRECTOS: HISTORIAL DE CONSULTAS Y TOP 3 SALUDABLES */}
          <View style={styles.toolsRow}>
            <TouchableOpacity style={styles.toolCardBtn} onPress={abrirHistorial}>
              <Text style={styles.toolIcon}>📋</Text>
              <Text style={styles.toolTitle}>Historial de Consultas</Text>
              <Text style={styles.toolSub}>Ver productos escaneados</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toolCardBtn, styles.toolCardHighlight]}
              onPress={() => setModalTop3(true)}
            >
              <Text style={styles.toolIcon}>🏆</Text>
              <Text style={styles.toolTitle}>Top 3 Saludables</Text>
              <Text style={styles.toolSub}>Mejores por categoría</Text>
            </TouchableOpacity>
          </View>

          {/* PREVISUALIZACIÓN DE IMAGEN */}
          {imagenUri && (
            <View style={styles.previewBox}>
              <Image source={{ uri: imagenUri }} style={styles.previewImage} resizeMode="contain" />
            </View>
          )}

          {/* CARGANDO ANÁLISIS */}
          {cargandoEscaneo && (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#38bdf8" />
              <Text style={styles.loadingText}>Analizando producto comestible...</Text>
            </View>
          )}

          {/* ALERTA NO COMESTIBLE O ERROR */}
          {errorEscaneo ? (
            <View style={styles.warningBox}>
              <Text style={styles.warningTitle}>Aviso</Text>
              <Text style={styles.warningText}>{errorEscaneo}</Text>
            </View>
          ) : null}

          {/* RESULTADO NUTRICIONAL */}
          {resultado && (
            <View style={styles.resultCard}>
              <Text style={styles.productName}>
                {resultado.nombreProducto || 'Producto analizado'}
              </Text>

              {resultado.evaluacionCAA && (
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: obtenerColorCAA(resultado.evaluacionCAA.clasificacion) },
                  ]}
                >
                  <Text style={styles.badgeText}>
                    {resultado.evaluacionCAA.clasificacion}
                  </Text>
                </View>
              )}

              {resultado.evaluacionCAA?.resumen && (
                <Text style={styles.summaryText}>{resultado.evaluacionCAA.resumen}</Text>
              )}

              {resultado.nutrientes && (
                <View style={styles.nutrientsBox}>
                  <Text style={styles.sectionHeading}>Información Nutricional</Text>
                  {Object.entries(resultado.nutrientes).map(([clave, valor]) => (
                    <View key={clave} style={styles.nutrientRow}>
                      <Text style={styles.nutrientKey}>{clave}</Text>
                      <Text style={styles.nutrientVal}>{String(valor)}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* ========================================================== */}
        {/* MODAL 1: HISTORIAL DE CONSULTAS                            */}
        {/* ========================================================== */}
        <Modal
          visible={modalHistorial}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setModalHistorial(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>📋 Historial de Consultas</Text>
                <TouchableOpacity
                  style={styles.closeModalBtn}
                  onPress={() => setModalHistorial(false)}
                >
                  <Text style={styles.closeModalText}>✕ Cerrar</Text>
                </TouchableOpacity>
              </View>

              {cargandoHistorial ? (
                <ActivityIndicator size="large" color="#38bdf8" style={{ marginVertical: 30 }} />
              ) : historial.length === 0 ? (
                <Text style={styles.emptyHistory}>
                  Todavía no tenés consultas registradas en tu historial.
                </Text>
              ) : (
                <ScrollView style={styles.modalScroll}>
                  {historial.map((item, idx) => (
                    <TouchableOpacity
                      key={item.id || idx}
                      style={styles.historyItem}
                      onPress={() => {
                        setResultado(item);
                        setErrorEscaneo('');
                        setModalHistorial(false);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.historyItemName}>
                          {item.nombreProducto || 'Producto escaneado'}
                        </Text>
                        <Text style={styles.historyItemDate}>
                          {item.fechaFormateada || item.fecha || ''}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.miniBadge,
                          {
                            backgroundColor: obtenerColorCAA(
                              item.evaluacionCAA?.clasificacion || ''
                            ),
                          },
                        ]}
                      >
                        <Text style={styles.miniBadgeText}>
                          {item.evaluacionCAA?.clasificacion || 'Analizado'}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>

        {/* ========================================================== */}
        {/* MODAL 2: TOP 3 ALIMENTOS MÁS SALUDABLES POR CATEGORÍA      */}
        {/* ========================================================== */}
        <Modal
          visible={modalTop3}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setModalTop3(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>🏆 Top 3 Saludables por Categoría</Text>
                <TouchableOpacity
                  style={styles.closeModalBtn}
                  onPress={() => setModalTop3(false)}
                >
                  <Text style={styles.closeModalText}>✕ Cerrar</Text>
                </TouchableOpacity>
              </View>

              {/* Selector de categorías */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.categoryTabs}
              >
                {Object.keys(TOP_SALUDABLES_POR_CATEGORIA).map((cat) => {
                  const activa = cat === categoriaSeleccionada;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.categoryChip, activa && styles.categoryChipActive]}
                      onPress={() => setCategoriaSeleccionada(cat)}
                    >
                      <Text
                        style={[
                          styles.categoryChipText,
                          activa && styles.categoryChipTextActive,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Listado Top 3 */}
              <ScrollView style={styles.modalScroll}>
                {TOP_SALUDABLES_POR_CATEGORIA[categoriaSeleccionada].map((item) => (
                  <View key={item.puesto} style={styles.topItemCard}>
                    <View style={styles.topRankBadge}>
                      <Text style={styles.topRankText}>#{item.puesto}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.topItemTitle}>{item.nombre}</Text>
                      <Text style={styles.topItemDetail}>{item.detalle}</Text>
                    </View>
                    <View style={styles.topScoreBox}>
                      <Text style={styles.topScoreNum}>{item.puntaje}</Text>
                      <Text style={styles.topScoreLabel}>CAA</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  // Auth
  authContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  authScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  authCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#1e293b',
    borderRadius: 18,
    padding: 24,
    borderWidth: 1,
    borderColor: '#334155',
  },
  logoBadge: {
    alignSelf: 'center',
    width: 74,
    height: 74,
    borderRadius: 20,
    backgroundColor: '#0f172a',
    borderWidth: 2,
    borderColor: '#38bdf8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  logoBadgeSmall: {
    width: 36,
    height: 36,
    borderRadius: 10,
    marginBottom: 0,
    borderWidth: 1.5,
  },
  logoFrame: {
    width: 44,
    height: 44,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#34d399',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoFrameSmall: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
  },
  logoLeaf: {
    width: 20,
    height: 26,
    backgroundColor: '#34d399',
    borderTopLeftRadius: 12,
    borderBottomRightRadius: 12,
    transform: [{ rotate: '18deg' }],
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoLeafSmall: {
    width: 10,
    height: 13,
  },
  logoLeafVein: {
    width: 2,
    height: 15,
    backgroundColor: '#0f172a',
    borderRadius: 2,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#f8fafc',
    textAlign: 'center',
  },
  brandSubtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#cbd5e1',
    marginBottom: 6,
  },
  emailNoticeBox: {
    backgroundColor: '#0c4a6e',
    borderWidth: 1,
    borderColor: '#0284c7',
    borderRadius: 8,
    padding: 9,
    marginBottom: 8,
  },
  emailNoticeText: {
    color: '#bae6fd',
    fontSize: 12,
    lineHeight: 17,
  },
  input: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#f8fafc',
    fontSize: 15,
    marginBottom: 14,
  },
  validationBox: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 10,
    marginTop: -6,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  validationRule: {
    fontSize: 12,
    marginBottom: 3,
  },
  ruleOk: {
    color: '#34d399',
    fontWeight: '600',
  },
  rulePending: {
    color: '#94a3b8',
  },
  errorText: {
    color: '#f87171',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 12,
  },
  successText: {
    color: '#34d399',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 12,
  },
  submitButton: {
    backgroundColor: '#0284c7',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 18,
  },
  registerPrompt: {
    color: '#94a3b8',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 10,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#38bdf8',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#38bdf8',
    fontSize: 14,
    fontWeight: '600',
  },
  //ocultar/mostrar contraseña
  passwordWrapper: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: '#0f172a',
  borderWidth: 1,
  borderColor: '#334155',
  borderRadius: 10,
},
passwordInput: {
  flex: 1,
  paddingHorizontal: 14,
  paddingVertical: 11,
  color: '#f8fafc',
  fontSize: 15,
},
eyeButton: {
  paddingHorizontal: 12,
  paddingVertical: 10,
},
eyeIcon: {
  fontSize: 18,
},

  // Principal
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  headerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f8fafc',
  },
  logoutButton: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logoutButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 13,
  },
  scrollContent: {
    padding: 18,
    maxWidth: 650,
    width: '100%',
    alignSelf: 'center',
  },

  // Cartel Bienvenida
  welcomeBanner: {
    backgroundColor: '#0c4a6e',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#0284c7',
    marginBottom: 16,
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f0f9ff',
  },
  welcomeSubtitle: {
    fontSize: 13,
    color: '#bae6fd',
    marginTop: 4,
  },

  // Escáner
  scanCard: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 14,
  },
  scanTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#f8fafc',
    marginBottom: 6,
  },
  scanHint: {
    fontSize: 13,
    color: '#94a3b8',
    marginBottom: 16,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cameraBtn: {
    backgroundColor: '#0284c7',
  },
  galleryBtn: {
    backgroundColor: '#0d9488',
  },
  actionBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
  },

  // Botones Historial + Top 3
  toolsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  toolCardBtn: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  toolCardHighlight: {
    borderColor: '#10b981',
    backgroundColor: '#064e3b',
  },
  toolIcon: {
    fontSize: 22,
    marginBottom: 6,
  },
  toolTitle: {
    color: '#f8fafc',
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 2,
  },
  toolSub: {
    color: '#cbd5e1',
    fontSize: 12,
  },

  previewBox: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 10,
    marginBottom: 16,
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    height: 220,
    borderRadius: 8,
  },
  loadingBox: {
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    marginBottom: 16,
  },
  loadingText: {
    color: '#cbd5e1',
    marginTop: 10,
    fontSize: 14,
  },
  warningBox: {
    backgroundColor: '#451a1a',
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  warningTitle: {
    color: '#fca5a5',
    fontWeight: 'bold',
    fontSize: 15,
    marginBottom: 4,
  },
  warningText: {
    color: '#fecaca',
    fontSize: 14,
    lineHeight: 20,
  },
  resultCard: {
    backgroundColor: '#1e293b',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
  },
  productName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f8fafc',
    marginBottom: 10,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  badgeText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  summaryText: {
    color: '#cbd5e1',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  nutrientsBox: {
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 12,
  },
  sectionHeading: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  nutrientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#0f172a',
  },
  nutrientKey: {
    color: '#e2e8f0',
    fontSize: 14,
  },
  nutrientVal: {
    color: '#38bdf8',
    fontWeight: '600',
    fontSize: 14,
  },

  // Modales
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.78)',
    justifyContent: 'center',
    padding: 18,
  },
  modalContent: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
    maxHeight: '82%',
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
    paddingBottom: 10,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#f8fafc',
    flex: 1,
  },
  closeModalBtn: {
    backgroundColor: '#334155',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  closeModalText: {
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: '600',
  },
  modalScroll: {
    marginTop: 4,
  },
  emptyHistory: {
    color: '#94a3b8',
    textAlign: 'center',
    paddingVertical: 30,
    fontSize: 14,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0f172a',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 10,
  },
  historyItemName: {
    color: '#f8fafc',
    fontWeight: '600',
    fontSize: 15,
  },
  historyItemDate: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 2,
  },
  miniBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  miniBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },

  // Top 3
  categoryTabs: {
    flexGrow: 0,
    marginBottom: 12,
  },
  categoryChip: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  categoryChipActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  categoryChipText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
  },
  categoryChipTextActive: {
    color: '#0f172a',
    fontWeight: 'bold',
  },
  topItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#334155',
    gap: 12,
  },
  topRankBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topRankText: {
    color: '#0f172a',
    fontWeight: 'bold',
    fontSize: 14,
  },
  topItemTitle: {
    color: '#f8fafc',
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 3,
  },
  topItemDetail: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 16,
  },
  topScoreBox: {
    alignItems: 'center',
    backgroundColor: '#1e293b',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
  },
  topScoreNum: {
    color: '#34d399',
    fontWeight: 'bold',
    fontSize: 15,
  },
  topScoreLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: 'bold',
  },
});