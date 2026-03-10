"""
Evaluation — SQuAD Exact Match and F1 Score computation
"""
import os
import re
import json
import string
from typing import Dict, List, Tuple


def normalize_answer(s: str) -> str:
    """Lower text, remove punctuation, articles, and extra whitespace."""
    def remove_articles(text):
        return re.sub(r'\b(a|an|the)\b', ' ', text)

    def white_space_fix(text):
        return ' '.join(text.split())

    def remove_punc(text):
        exclude = set(string.punctuation)
        return ''.join(ch for ch in text if ch not in exclude)

    def lower(text):
        return text.lower()

    return white_space_fix(remove_articles(remove_punc(lower(s))))


def get_tokens(s: str) -> List[str]:
    return normalize_answer(s).split() if s else []


def compute_exact(prediction: str, ground_truth: str) -> int:
    return int(normalize_answer(prediction) == normalize_answer(ground_truth))


def compute_f1(prediction: str, ground_truth: str) -> float:
    pred_tokens = get_tokens(prediction)
    truth_tokens = get_tokens(ground_truth)

    if not pred_tokens or not truth_tokens:
        return int(pred_tokens == truth_tokens)

    common = set(pred_tokens) & set(truth_tokens)
    num_same = sum(min(pred_tokens.count(t), truth_tokens.count(t)) for t in common)

    if num_same == 0:
        return 0.0

    precision = num_same / len(pred_tokens)
    recall = num_same / len(truth_tokens)
    f1 = (2 * precision * recall) / (precision + recall)
    return f1


def evaluate_on_squad(num_examples: int = 100) -> Dict:
    """
    Evaluate the QA model on a SQuAD validation subset.
    Downloads SQuAD via HuggingFace datasets if needed.
    Returns {exact_match, f1_score, total_examples, model_name}
    """
    try:
        from datasets import load_dataset
        import qa_model
        import retrieval

        print(f"[evaluation] Loading SQuAD validation set ({num_examples} examples)...")
        dataset = load_dataset("squad", split=f"validation[:{num_examples}]")

        exact_scores = []
        f1_scores = []

        for i, example in enumerate(dataset):
            question = example["question"]
            context = example["context"]
            # Ground truths (SQuAD has multiple valid answers)
            ground_truths = example["answers"]["text"]

            result = qa_model.answer_question(question, context)
            prediction = result.get("answer", "")

            # Score against best ground truth
            best_exact = max(compute_exact(prediction, gt) for gt in ground_truths)
            best_f1 = max(compute_f1(prediction, gt) for gt in ground_truths)

            exact_scores.append(best_exact)
            f1_scores.append(best_f1)

            if (i + 1) % 10 == 0:
                print(f"[evaluation] Processed {i + 1}/{num_examples}...")

        avg_em = round(sum(exact_scores) / len(exact_scores) * 100, 2)
        avg_f1 = round(sum(f1_scores) / len(f1_scores) * 100, 2)

        model_name = os.getenv("HF_MODEL", "deepset/minilm-uncased-squad2")

        result = {
            "exact_match": avg_em,
            "f1_score": avg_f1,
            "total_examples": num_examples,
            "model_name": model_name
        }

        # Save to disk
        dataset_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dataset")
        os.makedirs(dataset_dir, exist_ok=True)
        with open(os.path.join(dataset_dir, "eval_results.json"), "w") as f:
            json.dump(result, f, indent=2)

        print(f"[evaluation] EM: {avg_em}%, F1: {avg_f1}%")
        return result

    except Exception as e:
        print(f"[evaluation] Error: {e}")
        return {
            "exact_match": 0.0,
            "f1_score": 0.0,
            "total_examples": 0,
            "model_name": "error",
            "error": str(e)
        }


def load_cached_results() -> Dict:
    """Load previously run evaluation results from disk."""
    dataset_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "dataset")
    path = os.path.join(dataset_dir, "eval_results.json")
    if os.path.exists(path):
        with open(path) as f:
            return json.load(f)
    return {}
