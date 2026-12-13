// Controller: takes the request, calls the service, sends the response
const service = require('../services/issueService');

function send(res, result) {
  res.status(result.status).json({
    success: result.status < 400,
    message: result.message || 'OK',
    data: result.data === undefined ? null : result.data,
  });
}

exports.createIssue = async (req, res, next) => {
  try {
    send(res, await service.createIssue(req.body));
  } catch (err) {
    next(err);
  }
};

exports.getIssues = async (req, res, next) => {
  try {
    send(res, await service.getIssues(req.query));
  } catch (err) {
    next(err);
  }
};

exports.getStats = async (req, res, next) => {
  try {
    send(res, await service.getStats());
  } catch (err) {
    next(err);
  }
};

exports.getIssueById = async (req, res, next) => {
  try {
    send(res, await service.getIssueById(req.params.id));
  } catch (err) {
    next(err);
  }
};

exports.returnIssue = async (req, res, next) => {
  try {
    send(res, await service.returnIssue(req.params.id));
  } catch (err) {
    next(err);
  }
};
