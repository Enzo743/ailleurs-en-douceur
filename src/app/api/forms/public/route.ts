import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiError, serverError, devErrorDetail } from '@/lib/api';

/**
 * GET /api/forms/public?token=...
 * Route PUBLIQUE (sans session) utilisée par la page client /formulaire/[token].
 *
 * Le token identifie la demande de contact. On renvoie :
 * - le formulaire associé à la demande (formId), s'il existe ;
 * - sinon le formulaire actif correspondant au packageType de la demande ;
 * - data: null si aucun formulaire n'est disponible.
 *
 * Ne JAMAIS exposer ici les stats, réponses récentes ou données d'autres contacts.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return apiError('Le token est requis', 400);
    }

    const contactRequest = await prisma.contactRequest.findUnique({
      where: { token },
      select: { id: true, packageType: true, formId: true },
    });

    if (!contactRequest) {
      return apiError('Demande de contact non trouvée', 404);
    }

    const formInclude = {
      fields: { orderBy: { order: 'asc' as const } },
      sections: {
        orderBy: { order: 'asc' as const },
        include: { fields: { orderBy: { order: 'asc' as const } } },
      },
    };

    const form = contactRequest.formId
      ? await prisma.customForm.findUnique({
          where: { id: contactRequest.formId },
          include: formInclude,
        })
      : await prisma.customForm.findFirst({
          where: { packageType: contactRequest.packageType, isActive: true },
          orderBy: { createdAt: 'asc' },
          include: formInclude,
        });

    if (!form) {
      return NextResponse.json({ success: true, data: null }, { status: 200 });
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          id: form.id,
          name: form.name,
          description: form.description,
          successMessage: form.successMessage,
          isActive: form.isActive,
          sections: form.sections.map((section) => ({
            id: section.id,
            name: section.name,
            description: section.description,
            order: section.order,
            fieldIds: section.fields.map((f) => f.id),
          })),
          fields: form.fields.map((field) => ({
            id: field.id,
            label: field.label,
            key: field.key,
            type: field.type,
            placeholder: field.placeholder,
            required: field.required,
            allowOtherOption: field.allowOtherOption,
            options: field.options,
            defaultValue: field.defaultValue,
            minValue: field.minValue,
            maxValue: field.maxValue,
            order: field.order,
            sectionId: field.sectionId,
          })),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    return serverError(
      'Error fetching public form:',
      'Une erreur est survenue lors de la récupération du formulaire',
      error,
      { message: devErrorDetail(error) }
    );
  }
}
