const express = require('express')
const router = express.Router()
const User = require('./User')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const auth = require('../middleware/AuthMiddleware')

const JWTSecret = process.env.JWT_SECRET || 'secret123'

// Listar usuários (rota protegida)
router.get('/admin/users', auth, (req, res) => {
    User.findAll().then(users => {
        res.render('admin/users/index', { users: users })
    })
})

// Tela de criação de usuário
router.get('/create', (req, res) => {
    res.render('admin/users/create')
})

// Registro de novo usuário
router.post('/register', (req, res) => {
    const name = req.body.name
    const email = req.body.email
    const password = req.body.password

    User.findOne({ where: { email: email } }).then(user => {
        if (user == undefined) {
            const salt = bcrypt.genSaltSync(10)
            const hash = bcrypt.hashSync(password, salt)

            User.create({
                name: name,
                email: email,
                password: hash
            }).then(() => {
                res.redirect('/')
            }).catch(() => {
                res.redirect('/')
            })
        } else {
            res.redirect('/create')
        }
    })
})

// Autenticação via email/senha (API JWT)
router.post('/authenticate', (req, res) => {
    const email = req.body.email
    const password = req.body.password

    User.findOne({ where: { email: email } }).then(user => {
        if (user) {
            const correct = bcrypt.compareSync(password, user.password)
            if (correct) {
                jwt.sign(
                    { id: user.id, email: user.email, name: user.name },
                    JWTSecret,
                    { expiresIn: '48h' },
                    (err, token) => {
                        if (err) {
                            res.status(400).json({ error: 'Falha interna' })
                        } else {
                            res.cookie('token', token, {
                                httpOnly: true,
                                secure: process.env.NODE_ENV === 'production',
                                maxAge: 48 * 60 * 60 * 1000
                            })
                            // res.json({ token: token })
                            res.redirect('/')
                        }
                    }
                )
            } else {
                res.redirect('/login')
            }
        } else {
            res.redirect('/login')
        }
    })
})

router.get('/login', (req, res) => {
    res.render('admin/users/login')
})

// Login via usuário/senha (com renderização de página)
router.post('/login', async (req, res) => {
    const { usuario, senha } = req.body

    try {
        const user = await User.findOne({
            where: { usuario },
            attributes: ['id', 'usuario', 'senha', 'role'],
        })

        if (!user) {
            return res.render('login', { message: 'Usuário não encontrado', type: 'danger' })
        }

        const senhaValida = await bcrypt.compare(senha, user.senha)
        if (!senhaValida) {
            return res.render('login', { message: 'Senha errada', type: 'warning' })
        }

        const token = jwt.sign(
            { id: user.id, usuario: user.usuario, role: user.role },
            JWTSecret,
            { expiresIn: '1h' }
        )

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 3600000
        })

        const message = user.role === 'admin' ? "Logado como ADM" : "Login realizado com sucesso";
        res.render('login', { message: message, type: 'success' })
        // res.redirect('/')

    } catch (err) {
        res.status(500).json({ message: 'Erro ao logar', erro: err })
    }
})

// Logout
router.get('/logout', (req, res) => {
    // Remove o cookie com configurações compatíveis
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' // Mais compatível que 'strict'
    })
    
    // Redireciona para a página inicial
    res.redirect('/')
})

module.exports = router
