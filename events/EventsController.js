const express = require('express')
const router = express.Router()
const Events = require('./Events')
const multer = require('multer')
const fs = require('fs').promises;
const path = require('path')
const PDFDocument = require('pdfkit')
const User = require('../users/User');
const Participacao = require('./Participacao');
const auth = require('../middleware/AuthMiddleware');

// Configuração do Multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/armazernarBanner')
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname)
        const uniqueName = Date.now() + ext
        cb(null, uniqueName)
    }
});

const upload = multer({ storage })

router.get('/', async (req, res) => {
  try {
    const userId = res.locals.user?.id

    const events = await Events.findAll({
      order: [['createdAt', 'desc']]
    })

    res.render('index', { events, userId })
  } catch (err) {
    console.error('Erro ao carregar eventos:', err)
    res.status(500).send('Erro interno no servidor')
  }
})


router.get('/admin/events', (req, res) => {
    Events.findAll({
        order: [['createdAt', 'desc']]
    }).then(events => {
        res.render('admin/events/index', { events })
    }).catch(err => {
        console.log('Houve um erro ao buscar eventos: ' + err)
        res.redirect('/')
    })
})

router.get('/admin/events/new', (req, res) => {
    res.render('admin/events/new')
})

router.post('/event/save', upload.single('banner'), async (req, res) => {
    const { title, date, location, body } = req.body
    const banner = req.file ? `armazernarBanner/${req.file.filename}` : null

    try {
        await Events.create({
            title,
            date,
            location,
            body,
            banner
        })
        res.redirect('/admin/events')
    } catch (err) {
        console.error(err)
        res.send('Erro ao salvar evento.')
    }
})

router.get('/admin/events/edit/:id', (req, res) => {
    const id = req.params.id
    Events.findByPk(id).then(event => {
        if (event) {
            res.render('admin/events/edit', { event })
        } else {
            res.redirect('/')
        }
    }).catch(err => {
        res.redirect('/')
    })
})

router.post('/event/update', upload.single('banner'), async (req, res) => {
    const { id, title, date, location, body } = req.body
    const updateData = { title, date, location, body }

    try {
        if (req.file) {
            updateData.banner = `armazernarBanner/${req.file.filename}`

            const eventoAnterior = await Events.findByPk(id)
            if (eventoAnterior && eventoAnterior.banner) {
                await fs.unlink(path.join('public', eventoAnterior.banner)).catch(() => { })
            }
        }

        await Events.update(updateData, { where: { id } })
        res.redirect('/admin/events')
    } catch (err) {
        console.error('Erro ao atualizar evento:', err)
        res.redirect('/')
    }
})

router.post('/event/delete', async (req, res) => {
    const id = req.body.id

    if (id !== undefined && !isNaN(id)) {
        try {
            const event = await Events.findByPk(id)

            if (event) {

                if (event.banner) {
                    const bannerPath = path.join('public', event.banner)
                    await fs.unlink(bannerPath).catch(() => {
                        console.warn('Não foi possível deletar o arquivo do banner (talvez já tenha sido removido).')
                    })
                }
                await Events.destroy({
                    where: { id }
                })

                res.redirect('/admin/events')
            } else {
                res.redirect('/admin/events')
            }
        } catch (err) {
            console.error('Erro ao excluir evento:', err)
            res.redirect('/admin/events')
        }
    } else {
        res.redirect('/admin/events')
    }
})

router.get('/event/:id/lista', auth, async (req, res) => {
    const userId = req.user.id
    const eventoId = req.params.id

    try {
        await Participacao.findOrCreate({
            where: {
                usuario_id: userId,
                evento_id: eventoId
            }
        })

        res.redirect(`/event/${eventoId}`)
    } catch (err) {
        console.error('Erro ao registrar participação:', err)
        res.redirect('/')
    }
})

router.get('/event/:id', async (req, res) => {
    const id = req.params.id

    // Declarar userId aqui
    const userId = res.locals.user?.id

    let jaParticipou = false

    if (userId) {
        const participacaoExistente = await Participacao.findOne({
            where: {
                usuario_id: userId,
                evento_id: id
            }
        });
        jaParticipou = !!participacaoExistente;
    }

    try {
        const event = await Events.findByPk(id)

        if (!event) return res.redirect('/')

        const dateFormatada = new Date(event.date).toLocaleString('pt-BR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'America/Sao_Paulo',
            timeZoneName: 'short'
        });

        const participacoes = await Participacao.findAll({
            where: { evento_id: id },
            include: [{ model: User, attributes: ['name'] }]
        })

        const participantes = participacoes.map(p => p.user?.name || 'Usuário desconhecido')

        res.render('infEvent', {
            event: {
                ...event.dataValues,
                dateFormatada,
                locationUpper: event.location.toUpperCase()
            },
            participantes,
            userId,
            jaParticipou
        });
    } catch (err) {
        console.error(err)
        res.redirect('/')
    }
})

router.get('/admin/events/report/:id/pdf', async (req, res) => {
    const eventId = req.params.id

    try {
        const evento = await Events.findByPk(eventId)
        if (!evento) {
            return res.status(404).send('Evento não encontrado')
        }

        const participacoes = await Participacao.findAll({
            where: { evento_id: eventId },
            include: [User]
        })

        const doc = new PDFDocument()

        res.setHeader('Content-Disposition', `attachment; filename=relatorio_evento_${evento.id}.pdf`)
        res.setHeader('Content-Type', 'application/pdf')

        doc.pipe(res)

        doc.fontSize(18).text(`Relatório do Evento: ${evento.title}`, { underline: true })
        doc.moveDown()

        doc.fontSize(12).text(`Local: ${evento.location}`)
        doc.text(`Data: ${evento.date.toLocaleDateString()}`)
        doc.moveDown()

        doc.fontSize(14).text('Descrição:', { underline: true })
        doc.moveDown(0.5)
        doc.fontSize(12).text(evento.body, {
            align: 'justify'
        })
        doc.moveDown()

        doc.fontSize(14).text('Participantes Confirmados:', { underline: true })
        doc.moveDown()

        if (participacoes.length > 0) {
            participacoes.forEach((p, index) => {
                doc.fontSize(12).text(`${index + 1}. ${p.user.name} - ${p.user.email}`)
            })
        } else {
            doc.fontSize(12).text('Nenhum participante confirmado.')
        }

        doc.end()

    } catch (error) {
        console.error(error)
        res.status(500).send('Erro ao gerar PDF')
    }
})


module.exports = router
