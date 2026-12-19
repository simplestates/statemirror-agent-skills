export async function genericHandler(request, logger) {
  logger.info({ requestId: request.id, route: request.route }, 'request received');
  return { status: 200 };
}
