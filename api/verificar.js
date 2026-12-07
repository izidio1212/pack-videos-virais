export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const accessToken = process.env.MP_ACCESS_TOKEN;
  const driveUrl = process.env.GOOGLE_DRIVE_URL;

  if (!accessToken) {
    return res.status(500).json({
      aprovado: false,
      mensagem: 'Variável MP_ACCESS_TOKEN não configurada na Vercel.'
    });
  }

  if (!driveUrl) {
    return res.status(500).json({
      aprovado: false,
      mensagem: 'Variável GOOGLE_DRIVE_URL não configurada na Vercel.'
    });
  }

  try {
    const { pedido = '', payment_id = '' } = req.query || {};
    const pedidoLimpo = String(pedido).trim();
    const paymentIdLimpo = String(payment_id).trim();

    if (!pedidoLimpo && !paymentIdLimpo) {
      return res.status(400).json({
        aprovado: false,
        mensagem: 'Identificador do pedido ou pagamento não informado.'
      });
    }

    let pagamentoAprovado = null;

    if (paymentIdLimpo) {
      const respPagamento = await fetch(
        `https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentIdLimpo)}`,
        {
          headers: { 'Authorization': `Bearer ${accessToken}` }
        }
      );

      if (respPagamento.ok) {
        const dadosPagamento = await respPagamento.json();
        if (dadosPagamento.status === 'approved') {
          pagamentoAprovado = dadosPagamento;
        }
      }
    }

    if (!pagamentoAprovado && pedidoLimpo) {
      const buscaUrl = new URL('https://api.mercadopago.com/v1/payments/search');
      buscaUrl.searchParams.set('external_reference', pedidoLimpo);
      buscaUrl.searchParams.set('sort', 'date_created');
      buscaUrl.searchParams.set('criteria', 'desc');

      const respBusca = await fetch(buscaUrl.toString(), {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      if (respBusca.ok) {
        const dadosBusca = await respBusca.json();
        const resultados = Array.isArray(dadosBusca.results) ? dadosBusca.results : [];
        pagamentoAprovado = resultados.find((item) => item && item.status === 'approved') || null;
      }
    }

    if (pagamentoAprovado) {
      return res.status(200).json({
        aprovado: true,
        driveUrl,
        paymentId: pagamentoAprovado.id
      });
    }

    return res.status(200).json({
      aprovado: false,
      mensagem: 'Pagamento ainda não consta como aprovado. Se acabou de pagar, aguarde alguns segundos e clique em verificar novamente.'
    });
  } catch (err) {
    return res.status(500).json({
      aprovado: false,
      mensagem: 'Erro ao consultar o status do pagamento no Mercado Pago.'
    });
  }
}
