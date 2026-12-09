import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({ ok: true, mensaje: 'API del restaurante funcionando' });
});

// GET /api/menu -> categorías con sus platillos
app.get('/api/menu', async (req, res) => {
  try {
    const categorias = await pool.query('SELECT * FROM categorias ORDER BY id');
    const platillos = await pool.query('SELECT * FROM platillos ORDER BY id');

    const menu = categorias.rows.map((cat) => ({
      id: cat.id,
      titulo: cat.titulo,
      imagen: cat.imagen,
      items: platillos.rows
        .filter((p) => p.categoria_id === cat.id)
        .map((p) => ({ nombre: p.nombre, precio: Number(p.precio) }))
    }));

    res.json(menu);
     } catch (error) {
    console.log('ERROR MENU:', error.message);
    res.status(500).json({ error: 'No se pudo obtener el menú', detalle: error.message });
  }
 
});

// POST /api/reservas -> guarda una reserva
app.post('/api/reservas', async (req, res) => {
  const { nombre, email, fecha, personas } = req.body;

  if (!nombre || !fecha) {
    return res.status(400).json({ error: 'Nombre y fecha son obligatorios' });
  }

  try {
    const resultado = await pool.query(
      `INSERT INTO reservas (nombre, email, fecha, personas)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [nombre, email || null, fecha, personas || 2]
    );
    res.status(201).json(resultado.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'No se pudo guardar la reserva' });
  }
});

// POST /api/suscriptores -> guarda un correo del newsletter
app.post('/api/suscriptores', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'El correo es obligatorio' });
  }

  try {
    const resultado = await pool.query(
      `INSERT INTO suscriptores (email) VALUES ($1)
       ON CONFLICT (email) DO NOTHING RETURNING *`,
      [email]
    );
    res.status(201).json(resultado.rows[0] || { mensaje: 'Ya estaba suscrito' });
  } catch (error) {
    res.status(500).json({ error: 'No se pudo guardar el correo' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});
